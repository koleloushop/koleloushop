import { Body, Controller, Delete, Get, HttpCode, Injectable, Module, NotFoundException, Param, Patch, Post, Put, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ArrayMaxSize, IsArray, IsEmail, IsIn, IsObject, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Response } from 'express';
import { verifyHuman } from '../auth/captcha';
import { AuthUser, Can, Client, ClientInfo, CurrentUser, Lang, Public } from '../../common/decorators';
import { json } from '../../common/json';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { NotifyService } from '../core/notify.service';
import { RealtimeGateway } from '../core/realtime.gateway';
import { MediaService } from '../media/media.service';

class MessageDto {
  @ApiProperty() @IsString() @Length(2, 4000) message: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayMaxSize(5) @IsString({ each: true }) photoIds?: string[];
}
class NewConversationDto extends MessageDto {
  @ApiProperty() @IsString() @Length(2, 160) subject: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) orderNumber?: string;
}
class ContactDto extends NewConversationDto {
  @ApiProperty() @IsString() @Length(1, 80) name: string;
  @ApiProperty() @IsEmail() email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(3000) captchaToken?: string;
}
class StatusDto {
  @ApiProperty() @IsIn(['open', 'pending', 'closed']) status: string;
}
class CannedDto {
  @ApiProperty() @IsString() @Length(1, 80) title: string;
  @ApiProperty() @IsObject() body: Record<string, string>;
}

const publicThread = { messages: { orderBy: { createdAt: 'asc' as const }, select: { id: true, fromStaff: true, body: true, attachments: true, createdAt: true } } };

@Injectable()
class MessagingService {
  constructor(private readonly db: PrismaService, private readonly notify: NotifyService, private readonly media: MediaService, private readonly realtime: RealtimeGateway) {}

  private async alert(c: { id: string; name: string; email: string; subject: string }) {
    await this.notify.staff('admin.new_message', { vars: { from: c.name || c.email, subject: c.subject }, path: `/admin/messages/${c.id}` });
  }

  async open(d: NewConversationDto, who: { userId?: string; name: string; email: string }) {
    const attachments = who.userId ? await this.media.ownedPhotos(d.photoIds ?? [], who.userId, 'message') : [];
    const c = await this.db.conversation.create({
      data: { userId: who.userId, name: who.name, email: who.email.toLowerCase(), subject: d.subject, orderNumber: d.orderNumber?.toUpperCase(), messages: { create: { body: d.message, authorId: who.userId, attachments } } },
      include: publicThread,
    });
    await this.alert(c);
    return c;
  }

  async customerReply(conversationId: string, d: MessageDto, userId?: string) {
    const attachments = userId ? await this.media.ownedPhotos(d.photoIds ?? [], userId, 'message') : [];
    await this.db.message.create({ data: { conversationId, body: d.message, authorId: userId, attachments } });
    const c = await this.db.conversation.update({ where: { id: conversationId }, data: { status: 'open', unreadByStaff: true, lastMessageAt: new Date() }, include: publicThread });
    await this.alert(c);
    return c;
  }

  async staffReply(id: string, body: string, staffId: string) {
    const c = await this.db.conversation.findUnique({ where: { id } });
    if (!c) throw new NotFoundException();
    await this.db.message.create({ data: { conversationId: id, body, fromStaff: true, authorId: staffId } });
    await this.db.conversation.update({ where: { id }, data: { status: 'pending', unreadByStaff: false, lastMessageAt: new Date() } });
    await this.notify.send('message.reply', { userId: c.userId, email: c.email, path: c.userId ? `/account/messages/${c.id}` : `/support/${c.token}`, vars: { name: c.name, subject: c.subject, message: body } });
    if (c.userId) this.realtime.toUser(c.userId, 'message', { conversationId: id });
    return this.db.conversation.findUnique({ where: { id }, include: publicThread });
  }

  async byToken(token: string) {
    const c = await this.db.conversation.findUnique({ where: { token }, include: publicThread });
    if (!c) throw new NotFoundException();
    return c;
  }

  async owned(id: string, userId: string) {
    const c = await this.db.conversation.findFirst({ where: { id, userId }, include: publicThread });
    if (!c) throw new NotFoundException();
    return c;
  }
}

@ApiTags('Boutique - Contact')
@Controller()
class ContactController {
  constructor(private readonly messaging: MessagingService) {}

  @Public() @Throttle({ default: { limit: 4, ttl: 60_000 } })
  @Post('contact')
  async contact(@Body() dto: ContactDto, @ClientInfo() c: Client, @Lang() _lang: string) {
    await verifyHuman(dto.captchaToken, c.ip);
    const conversation = await this.messaging.open({ ...dto, photoIds: [] }, { name: dto.name, email: dto.email });
    return { received: true, token: conversation.token };
  }

  @Public() @Get('conversations/:token') get(@Param('token') token: string) { return this.messaging.byToken(token); }

  @Public() @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @Post('conversations/:token/messages')
  async reply(@Param('token') token: string, @Body() dto: MessageDto) {
    const c = await this.messaging.byToken(token);
    return this.messaging.customerReply(c.id, dto);
  }
}

@ApiTags('Mon compte - Messages')
@ApiBearerAuth()
@Controller('me/conversations')
class MyMessagesController {
  constructor(private readonly messaging: MessagingService, private readonly db: PrismaService) {}

  @Get() list(@CurrentUser() u: AuthUser) { return this.db.conversation.findMany({ where: { userId: u.id }, orderBy: { lastMessageAt: 'desc' }, include: { messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { body: true, fromStaff: true, createdAt: true } } } }); }

  @Post()
  async open(@CurrentUser() u: AuthUser, @Body() dto: NewConversationDto) {
    const user = await this.db.user.findUniqueOrThrow({ where: { id: u.id } });
    return this.messaging.open(dto, { userId: u.id, email: user.email, name: `${user.firstName} ${user.lastName}`.trim() });
  }

  @Get(':id') get(@CurrentUser() u: AuthUser, @Param('id') id: string) { return this.messaging.owned(id, u.id); }

  @Post(':id/messages')
  async reply(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: MessageDto) {
    await this.messaging.owned(id, u.id);
    return this.messaging.customerReply(id, dto, u.id);
  }
}

@ApiTags('Admin - Messagerie')
@ApiBearerAuth()
@Controller('admin/messages')
class AdminMessagesController {
  constructor(private readonly messaging: MessagingService, private readonly db: PrismaService, private readonly media: MediaService) {}

  @Can('messages.manage') @Get()
  async list(@Query() q: PageQuery, @Query('status') status?: string) {
    const where = { status: status || undefined, OR: q.q ? [{ email: { contains: q.q.toLowerCase() } }, { subject: { contains: q.q, mode: 'insensitive' as const } }, { orderNumber: q.q.toUpperCase() }] : undefined };
    const [items, total, unread] = await Promise.all([this.db.conversation.findMany({ where, orderBy: [{ unreadByStaff: 'desc' }, { lastMessageAt: 'desc' }], ...paging(q), omit: { token: true } }), this.db.conversation.count({ where }), this.db.conversation.count({ where: { unreadByStaff: true } })]);
    return { ...paged(items, total, q), unread };
  }

  @Can('messages.manage') @Get('canned') canned() { return this.db.cannedReply.findMany({ orderBy: { title: 'asc' } }); }
  @Can('messages.manage') @Post('canned') addCanned(@Body() dto: CannedDto) { return this.db.cannedReply.create({ data: { title: dto.title, body: json(dto.body) } }); }
  @Can('messages.manage') @Put('canned/:id') editCanned(@Param('id') id: string, @Body() dto: CannedDto) { return this.db.cannedReply.update({ where: { id }, data: { title: dto.title, body: json(dto.body) } }); }
  @Can('messages.manage') @Delete('canned/:id') removeCanned(@Param('id') id: string) { return this.db.cannedReply.delete({ where: { id } }); }

  @Can('messages.manage') @Get(':id')
  async get(@Param('id') id: string) {
    const c = await this.db.conversation.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: 'asc' } } } });
    if (!c) throw new NotFoundException();
    if (c.unreadByStaff) await this.db.conversation.update({ where: { id }, data: { unreadByStaff: false } });
    return { ...c, token: undefined };
  }

  @Can('messages.manage') @Get(':id/photos/:mediaId')
  async photo(@Param('id') id: string, @Param('mediaId') mediaId: string, @Res() res: Response) {
    const message = await this.db.message.findFirst({ where: { conversationId: id, attachments: { has: mediaId } } });
    if (!message) throw new NotFoundException();
    const file = await this.media.file(mediaId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.data);
  }

  @Can('messages.manage') @Post(':id/reply') reply(@Param('id') id: string, @Body() dto: MessageDto, @CurrentUser() u: AuthUser) { return this.messaging.staffReply(id, dto.message, u.id); }
  @Can('messages.manage') @HttpCode(200) @Patch(':id') status(@Param('id') id: string, @Body() dto: StatusDto) { return this.db.conversation.update({ where: { id }, data: { status: dto.status }, omit: { token: true } }); }
}

@Module({ controllers: [ContactController, MyMessagesController, AdminMessagesController], providers: [MessagingService] })
export class MessagingModule {}
