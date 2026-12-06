import { BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { IsArray, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Response } from 'express';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { pickTranslation } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { hasPermissions } from '../auth/auth.guard';
import { SessionsService } from '../auth/sessions.service';
import { csv, ReportsService } from './reports.service';

class CustomerDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(['ACTIVE', 'BLOCKED']) status?: 'ACTIVE' | 'BLOCKED';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(4000) adminNotes?: string;
  @ApiPropertyOptional() @IsOptional() @IsArray() @IsString({ each: true }) groupIds?: string[];
}
class GroupDto {
  @ApiProperty() @IsString() @Length(1, 60) name: string;
}

const range = (from?: string, to?: string) => {
  const end = to ? new Date(to) : new Date();
  const start = from ? new Date(from) : new Date(end.getTime() - 30 * 86_400_000);
  if (Number.isNaN(+start) || Number.isNaN(+end) || start > end) throw new BadRequestException('Periode invalide');
  if (to && to.length === 10) end.setUTCHours(23, 59, 59, 999);
  return [start, end] as const;
};
const download = (res: Response, name: string, body: string) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.send(body);
};

@Injectable()
class CustomersService {
  constructor(private readonly db: PrismaService) {}

  private where(q?: string, groupId?: string): Prisma.UserWhereInput {
    return {
      isStaff: false, status: { not: 'DELETED' }, groups: groupId ? { some: { groupId } } : undefined,
      OR: q ? [{ email: { contains: q.toLowerCase() } }, { firstName: { contains: q, mode: 'insensitive' } }, { lastName: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] : undefined,
    };
  }

  private async stats(ids: string[]) {
    const rows = await this.db.order.groupBy({ by: ['userId'], where: { userId: { in: ids }, paidAt: { not: null }, status: { not: 'CANCELLED' } }, _count: true, _sum: { totalCents: true, giftCardCents: true, refundedCents: true }, _max: { paidAt: true } });
    return new Map(rows.map((r) => [r.userId, { orders: r._count, spentCents: (r._sum.totalCents ?? 0) + (r._sum.giftCardCents ?? 0) - (r._sum.refundedCents ?? 0), lastOrderAt: r._max.paidAt }]));
  }

  private row(u: Prisma.UserGetPayload<object>, s?: { orders: number; spentCents: number; lastOrderAt: Date | null }) {
    return { id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, phone: u.phone, status: u.status, locale: u.locale, createdAt: u.createdAt, verified: !!u.emailVerifiedAt, orders: s?.orders ?? 0, spentCents: s?.spentCents ?? 0, lastOrderAt: s?.lastOrderAt ?? null };
  }

  async list(q: PageQuery, groupId?: string) {
    const where = this.where(q.q, groupId);
    const [users, total] = await Promise.all([this.db.user.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.user.count({ where })]);
    const stats = await this.stats(users.map((u) => u.id));
    return paged(users.map((u) => this.row(u, stats.get(u.id))), total, q);
  }

  async get(id: string) {
    const u = await this.db.user.findFirst({ where: { id, isStaff: false }, include: { addresses: true, groups: { include: { group: true } }, orders: { orderBy: { createdAt: 'desc' }, take: 50, select: { id: true, number: true, status: true, totalCents: true, createdAt: true } }, consents: { orderBy: { createdAt: 'desc' }, take: 20 }, conversations: { orderBy: { lastMessageAt: 'desc' }, take: 10, select: { id: true, subject: true, status: true, lastMessageAt: true } } } });
    if (!u) throw new NotFoundException('Client introuvable');
    const stats = await this.stats([id]);
    return { ...this.row(u, stats.get(id)), adminNotes: u.adminNotes, addresses: u.addresses, groups: u.groups.map((g) => g.group), history: u.orders, consents: u.consents, conversations: u.conversations };
  }

  async export() {
    const users = await this.db.user.findMany({ where: this.where(), orderBy: { createdAt: 'desc' }, take: 50000 });
    const stats = await this.stats(users.map((u) => u.id));
    return csv(users.map((u) => ({ email: u.email, first_name: u.firstName, last_name: u.lastName, phone: u.phone ?? '', locale: u.locale, registered: u.createdAt.toISOString().slice(0, 10), orders: stats.get(u.id)?.orders ?? 0, spent: ((stats.get(u.id)?.spentCents ?? 0) / 100).toFixed(2) })));
  }
}

@ApiTags('Admin - Tableau de bord et rapports')
@ApiBearerAuth()
@Controller('admin')
class DashboardController {
  constructor(private readonly reports: ReportsService, private readonly db: PrismaService) {}

  @Can('dashboard.read') @Get('dashboard')
  async dashboard(@Query('days') days: string, @CurrentUser() u: AuthUser) {
    const data = await this.reports.dashboard(Math.min(Math.max(Number(days) || 30, 7), 365));
    // un preparateur voit les taches, pas le chiffre d'affaires
    if (hasPermissions(u.permissions, ['reports.read'])) return data;
    return { todo: data.todo, recentOrders: data.recentOrders.map((o) => ({ id: o.id, number: o.number, status: o.status, paidAt: o.paidAt, customer: o.customer })) };
  }

  @Can('settings.manage') @Get('setup') setup(@CurrentUser() u: AuthUser) { return this.reports.setup(u.id); }

  /** Recherche globale : produit, commande, client, depuis n'importe quel ecran. */
  @Can('dashboard.read') @Get('search')
  async search(@Query('q') q: string, @CurrentUser() u: AuthUser) {
    const term = String(q ?? '').trim();
    if (term.length < 2) return { orders: [], products: [], customers: [] };
    const can = (p: string) => hasPermissions(u.permissions, [p]);
    const [orders, products, customers] = await Promise.all([
      can('orders.read') ? this.db.order.findMany({ where: { OR: [{ number: { contains: term.toUpperCase() } }, { email: { contains: term.toLowerCase() } }, { shipments: { some: { trackingNumber: { contains: term.toUpperCase() } } } }] }, take: 6, orderBy: { createdAt: 'desc' }, select: { id: true, number: true, email: true, status: true, totalCents: true } }) : [],
      can('catalog.read') ? this.db.product.findMany({ where: { deletedAt: null, OR: [{ translations: { some: { name: { contains: term, mode: 'insensitive' } } } }, { variants: { some: { OR: [{ sku: { contains: term, mode: 'insensitive' } }, { barcode: term }] } } }] }, take: 6, include: { translations: true } }) : [],
      can('customers.read') ? this.db.user.findMany({ where: { isStaff: false, status: { not: 'DELETED' }, OR: [{ email: { contains: term.toLowerCase() } }, { lastName: { contains: term, mode: 'insensitive' } }, { firstName: { contains: term, mode: 'insensitive' } }] }, take: 6, select: { id: true, email: true, firstName: true, lastName: true } }) : [],
    ]);
    return { orders, products: products.map((p) => ({ id: p.id, status: p.status, name: pickTranslation(p.translations, 'fr')?.name })), customers };
  }

  @Can('reports.read') @Get('reports/sales')
  async sales(@Query('from') from: string, @Query('to') to: string, @Query('group') group: string, @Query('format') format: string, @Res({ passthrough: true }) res: Response) {
    const [a, b] = range(from, to);
    const rows = (await this.reports.sales(a, b, group ?? 'day')) as Record<string, unknown>[];
    if (format === 'csv') return download(res, `sales-${group ?? 'day'}.csv`, csv(rows));
    return rows;
  }

  @Can('reports.read') @Get('reports/taxes')
  async taxes(@Query('from') from: string, @Query('to') to: string, @Query('format') format: string, @Res({ passthrough: true }) res: Response) {
    const out = await this.reports.taxes(...range(from, to));
    if (format === 'csv') return download(res, 'sales-tax.csv', csv(out.period));
    return out;
  }

  @Can('reports.read') @Get('reports/accounting.csv')
  async accounting(@Query('from') from: string, @Query('to') to: string, @Res() res: Response) { download(res, 'accounting.csv', await this.reports.accounting(...range(from, to))); }
}

@ApiTags('Admin - Clients')
@ApiBearerAuth()
@Controller('admin/customers')
class CustomersController {
  constructor(private readonly db: PrismaService, private readonly customers: CustomersService, private readonly sessions: SessionsService) {}

  @Can('customers.read') @Get() list(@Query() q: PageQuery, @Query('groupId') groupId?: string) { return this.customers.list(q, groupId); }
  @Can('customers.read', 'reports.read') @Get('export') async export(@Res() res: Response) { download(res, 'customers.csv', await this.customers.export()); }
  @Can('customers.read') @Get('groups') groups() { return this.db.customerGroup.findMany({ include: { _count: { select: { members: true } } }, orderBy: { name: 'asc' } }); }
  @Can('customers.write') @Post('groups') addGroup(@Body() dto: GroupDto) { return this.db.customerGroup.create({ data: dto }); }
  @Can('customers.write') @Delete('groups/:id') removeGroup(@Param('id') id: string) { return this.db.customerGroup.delete({ where: { id } }); }
  @Can('customers.read') @Get(':id') get(@Param('id') id: string) { return this.customers.get(id); }

  @Can('customers.write') @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: CustomerDto) {
    await this.customers.get(id);
    await this.db.user.update({ where: { id }, data: { status: dto.status, adminNotes: dto.adminNotes } });
    if (dto.status === 'BLOCKED') await this.sessions.revokeAll(id);
    if (dto.groupIds) await this.db.$transaction([this.db.customerGroupMember.deleteMany({ where: { userId: id } }), this.db.customerGroupMember.createMany({ data: dto.groupIds.map((groupId) => ({ userId: id, groupId })) })]);
    return this.customers.get(id);
  }
}

@Module({ imports: [AuthModule], controllers: [DashboardController, CustomersController], providers: [ReportsService, CustomersService], exports: [ReportsService] })
export class AdminModule {}
