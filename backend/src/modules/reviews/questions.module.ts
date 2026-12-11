import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable, Module, NotFoundException, Param, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { IsIn, IsString, Length } from 'class-validator';
import { AppRequest, AuthUser, Can, CurrentUser, OptionalAuth } from '../../common/decorators';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { SettingsService } from '../core/settings.service';

/** Texte brut uniquement : on retire toute balise et on normalise les espaces. */
const plain = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

class QuestionDto {
  @ApiProperty() @IsString() productId: string;
  @ApiProperty() @IsString() @Length(8, 300) body: string;
}
class AnswerDto {
  @ApiProperty() @IsString() @Length(2, 1000) body: string;
}
class ModerateDto {
  @ApiProperty() @IsIn(['approved', 'rejected']) status: 'approved' | 'rejected';
}

@Injectable()
class QuestionsService {
  constructor(private readonly db: PrismaService, private readonly settings: SettingsService) {}

  /** Actif par defaut : se coupe avec le reglage « questions ». */
  async assertOn() {
    if ((await this.settings.features()).questions === false) throw new NotFoundException();
  }

  name(u: { firstName: string; lastName: string }) { return `${u.firstName} ${u.lastName.slice(0, 1)}.`.trim(); }

  async list(productId: string, q: PageQuery, search?: string) {
    await this.assertOn();
    const term = (search ?? '').trim().slice(0, 80);
    const where = { productId, status: 'approved', ...(term ? { OR: [{ body: { contains: term, mode: 'insensitive' as const } }, { answers: { some: { status: 'approved', body: { contains: term, mode: 'insensitive' as const } } } }] } : {}) };
    const [rows, total, all] = await Promise.all([
      this.db.productQuestion.findMany({
        where, orderBy: { createdAt: 'desc' }, ...paging(q),
        include: { user: { select: { firstName: true, lastName: true } }, answers: { where: { status: 'approved' }, orderBy: [{ isStaff: 'desc' }, { createdAt: 'asc' }], include: { user: { select: { firstName: true, lastName: true } } } } },
      }),
      this.db.productQuestion.count({ where }),
      this.db.productQuestion.count({ where: { productId, status: 'approved' } }),
    ]);
    return {
      ...paged(rows.map((r) => ({
        id: r.id, body: r.body, createdAt: r.createdAt, author: this.name(r.user),
        answers: r.answers.map((a) => ({ id: a.id, body: a.body, createdAt: a.createdAt, isStaff: a.isStaff, author: a.isStaff ? null : this.name(a.user) })),
      })), total, q),
      count: all,
    };
  }

  /** Un acheteur du produit peut repondre (apres moderation) ; l'equipe repond directement. */
  async canAnswer(productId: string, user: AuthUser) {
    if (user.isStaff) return true;
    return !!(await this.db.orderItem.findFirst({ where: { productId, order: { userId: user.id, paidAt: { not: null }, status: { in: ['SHIPPED', 'PARTIALLY_SHIPPED', 'DELIVERED'] } } }, select: { id: true } }));
  }

  async ask(user: AuthUser, d: QuestionDto) {
    await this.assertOn();
    const product = await this.db.product.findFirst({ where: { id: d.productId, status: 'PUBLISHED', deletedAt: null }, select: { id: true } });
    if (!product) throw new NotFoundException('Produit introuvable');
    const body = plain(d.body);
    if (body.length < 8) throw new BadRequestException('Question trop courte');
    const recent = await this.db.productQuestion.count({ where: { userId: user.id, createdAt: { gt: new Date(Date.now() - 86_400_000) } } });
    if (recent >= 10) throw new BadRequestException({ code: 'TOO_MANY', message: 'Trop de questions aujourd\'hui, reessayez demain' });
    return this.db.productQuestion.create({ data: { productId: d.productId, userId: user.id, body, status: user.isStaff ? 'approved' : 'pending' }, select: { id: true, status: true } });
  }

  async answer(user: AuthUser, questionId: string, d: AnswerDto) {
    await this.assertOn();
    const q = await this.db.productQuestion.findFirst({ where: { id: questionId, ...(user.isStaff ? { status: { not: 'rejected' } } : { status: 'approved' }) } });
    if (!q) throw new NotFoundException();
    if (!(await this.canAnswer(q.productId, user))) throw new ForbiddenException({ code: 'NOT_BUYER', message: 'Seuls les acheteurs du produit peuvent repondre' });
    const body = plain(d.body);
    if (body.length < 2) throw new BadRequestException('Reponse trop courte');
    // Une reponse de l'equipe publie aussi la question qu'elle accompagne.
    if (user.isStaff && q.status !== 'approved') await this.db.productQuestion.update({ where: { id: q.id }, data: { status: 'approved' } });
    return this.db.productAnswer.create({ data: { questionId, userId: user.id, body, isStaff: user.isStaff, status: user.isStaff ? 'approved' : 'pending' }, select: { id: true, status: true } });
  }
}

@ApiTags('Boutique - Questions et reponses')
@Controller()
class QuestionsController {
  constructor(private readonly service: QuestionsService) {}

  @OptionalAuth() @Get('products/:productId/questions')
  async list(@Param('productId') id: string, @Query() q: PageQuery, @Query('search') search: string, @Req() req: AppRequest) {
    const out = await this.service.list(id, q, search);
    return { ...out, canAnswer: req.user ? await this.service.canAnswer(id, req.user) : false };
  }
  @ApiBearerAuth() @Throttle({ default: { limit: 10, ttl: 60_000 } }) @Post('me/questions') ask(@CurrentUser() u: AuthUser, @Body() dto: QuestionDto) { return this.service.ask(u, dto); }
  @ApiBearerAuth() @Throttle({ default: { limit: 10, ttl: 60_000 } }) @Post('me/questions/:id/answers') answer(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: AnswerDto) { return this.service.answer(u, id, dto); }
}

@ApiTags('Admin - Questions et reponses')
@ApiBearerAuth()
@Controller('admin/questions')
class AdminQuestionsController {
  constructor(private readonly db: PrismaService, private readonly service: QuestionsService) {}

  /** status=pending : questions a valider ET questions publiees qui ont des reponses a valider */
  @Can('reviews.moderate') @Get()
  async list(@Query() q: PageQuery, @Query('status') status?: string) {
    const where = status === 'pending' ? { OR: [{ status: 'pending' }, { answers: { some: { status: 'pending' } } }] }
      : status === 'unanswered' ? { status: 'approved', answers: { none: { status: 'approved' } } }
      : status ? { status } : {};
    const [items, total] = await Promise.all([
      this.db.productQuestion.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(q), include: { product: { include: { translations: true } }, user: { select: { email: true, firstName: true, lastName: true } }, answers: { orderBy: { createdAt: 'asc' }, include: { user: { select: { firstName: true, lastName: true } } } } } }),
      this.db.productQuestion.count({ where }),
    ]);
    return paged(items, total, q);
  }
  @Can('reviews.moderate') @HttpCode(200) @Post(':id/moderate') moderate(@Param('id') id: string, @Body() dto: ModerateDto) { return this.db.productQuestion.update({ where: { id }, data: { status: dto.status } }); }
  @Can('reviews.moderate') @HttpCode(200) @Post(':id/answer') answer(@Param('id') id: string, @CurrentUser() u: AuthUser, @Body() dto: AnswerDto) { return this.service.answer({ ...u, isStaff: true }, id, dto); }
  @Can('reviews.moderate') @HttpCode(200) @Post('answers/:id/moderate') moderateAnswer(@Param('id') id: string, @Body() dto: ModerateDto) { return this.db.productAnswer.update({ where: { id }, data: { status: dto.status } }); }
  @Can('reviews.moderate') @Delete('answers/:id') removeAnswer(@Param('id') id: string) { return this.db.productAnswer.delete({ where: { id } }); }
  @Can('reviews.moderate') @Delete(':id') remove(@Param('id') id: string) { return this.db.productQuestion.delete({ where: { id } }); }
}

@Module({ controllers: [QuestionsController, AdminQuestionsController], providers: [QuestionsService] })
export class QuestionsModule {}
