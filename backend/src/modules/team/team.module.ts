import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Module, NotFoundException, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayNotEmpty, IsArray, IsEmail, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { randomToken, readableCode } from '../../common/crypto';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { slugify } from '../../common/i18n';
import { paged, PageQuery, paging } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthModule } from '../auth/auth.module';
import { SessionsService } from '../auth/sessions.service';
import { TokensService } from '../auth/tokens.service';
import { NotifyService } from '../core/notify.service';

class InviteDto {
  @ApiProperty() @Transform(({ value }) => String(value).trim().toLowerCase()) @IsEmail() email: string;
  @ApiProperty() @IsString() @Length(1, 60) firstName: string;
  @ApiProperty() @IsString() @Length(1, 60) lastName: string;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayNotEmpty() @IsString({ each: true }) roles: string[];
}
class MemberDto {
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayNotEmpty() @IsString({ each: true }) roles?: string[];
  @ApiPropertyOptional() @IsOptional() @IsIn(['ACTIVE', 'BLOCKED']) status?: 'ACTIVE' | 'BLOCKED';
}
class RoleDto {
  @ApiProperty() @IsString() @Length(2, 60) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) description?: string;
  @ApiProperty({ type: [String] }) @IsArray() @IsString({ each: true }) permissions: string[];
}

@ApiTags('Admin - Equipe et securite')
@ApiBearerAuth()
@Controller('admin/team')
class TeamController {
  constructor(private readonly db: PrismaService, private readonly tokens: TokensService, private readonly sessions: SessionsService, private readonly notify: NotifyService) {}

  /** Personne ne peut accorder un droit qu'il ne possede pas lui-meme. */
  private async assertCanGrant(actor: AuthUser, permissions: string[]) {
    if (actor.permissions.includes('*')) return;
    if (permissions.some((p) => !actor.permissions.includes(p))) throw new ForbiddenException('Vous ne pouvez pas accorder un droit superieur au votre');
  }

  private async roleIds(actor: AuthUser, keys: string[]) {
    const roles = await this.db.role.findMany({ where: { key: { in: keys } }, include: { permissions: true } });
    if (roles.length !== new Set(keys).size) throw new BadRequestException('Role inconnu');
    await this.assertCanGrant(actor, roles.flatMap((r) => r.permissions.map((p) => p.permissionKey)));
    return roles.map((r) => r.id);
  }

  @Can('team.manage') @Get('members')
  async members() {
    const list = await this.db.user.findMany({ where: { isStaff: true, status: { not: 'DELETED' } }, include: { roles: { include: { role: true } } }, orderBy: { createdAt: 'asc' } });
    return list.map((u) => ({ id: u.id, email: u.email, firstName: u.firstName, lastName: u.lastName, status: u.status, lastLoginAt: u.lastLoginAt, twoFactor: !!u.twoFactorEnabledAt, roles: u.roles.map((r) => r.role.key) }));
  }

  @Can('team.manage') @Post('members')
  async invite(@CurrentUser() actor: AuthUser, @Body() dto: InviteDto) {
    const ids = await this.roleIds(actor, dto.roles);
    if (await this.db.user.findUnique({ where: { email: dto.email } })) throw new BadRequestException({ code: 'EMAIL_TAKEN', message: 'Cet e-mail a deja un compte' });
    const user = await this.db.user.create({ data: { email: dto.email, firstName: dto.firstName, lastName: dto.lastName, isStaff: true, referralCode: readableCode(8), roles: { create: ids.map((roleId) => ({ roleId })) } } });
    const code = await this.tokens.issue(user.id, 'STAFF_INVITE', 60 * 48, randomToken(12));
    await this.notify.send('account.staff_invite', { userId: user.id, vars: { code }, path: `/admin/invite?email=${encodeURIComponent(user.email)}&code=${code}` });
    return { id: user.id };
  }

  @Can('team.manage') @Patch('members/:id')
  async update(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: MemberDto) {
    const member = await this.db.user.findFirst({ where: { id, isStaff: true }, include: { roles: { include: { role: { include: { permissions: true } } } } } });
    if (!member) throw new NotFoundException();
    if (id === actor.id) throw new BadRequestException('Vous ne pouvez pas modifier vos propres droits');
    await this.assertCanGrant(actor, member.roles.flatMap((r) => r.role.permissions.map((p) => p.permissionKey)));
    if (dto.roles) {
      const ids = await this.roleIds(actor, dto.roles);
      await this.db.$transaction([this.db.userRole.deleteMany({ where: { userId: id } }), this.db.userRole.createMany({ data: ids.map((roleId) => ({ userId: id, roleId })) })]);
    }
    if (dto.status) await this.db.user.update({ where: { id }, data: { status: dto.status } });
    await this.sessions.revokeAll(id);
    return { id };
  }

  @Can('team.manage') @Get('roles')
  async roles() {
    const [roles, permissions] = await Promise.all([this.db.role.findMany({ include: { permissions: true, _count: { select: { users: true } } } }), this.db.permission.findMany()]);
    return { roles: roles.map((r) => ({ ...r, permissions: r.permissions.map((p) => p.permissionKey) })), permissions };
  }

  @Can('team.manage') @Post('roles')
  async createRole(@CurrentUser() actor: AuthUser, @Body() dto: RoleDto) {
    await this.assertCanGrant(actor, dto.permissions);
    return this.db.role.create({ data: { key: slugify(dto.name), name: dto.name, description: dto.description ?? '', permissions: { create: dto.permissions.map((permissionKey) => ({ permissionKey })) } } });
  }

  @Can('team.manage') @Patch('roles/:id')
  async editRole(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: RoleDto) {
    const role = await this.db.role.findUniqueOrThrow({ where: { id }, include: { permissions: true } });
    if (role.key === 'owner' || role.key === 'agency') throw new BadRequestException('Ce role ne se modifie pas');
    await this.assertCanGrant(actor, [...dto.permissions, ...role.permissions.map((p) => p.permissionKey)]);
    await this.db.$transaction([
      this.db.rolePermission.deleteMany({ where: { roleId: id } }),
      this.db.role.update({ where: { id }, data: { name: dto.name, description: dto.description, permissions: { create: dto.permissions.map((permissionKey) => ({ permissionKey })) } } }),
    ]);
    return { id };
  }

  @Can('team.manage') @Delete('roles/:id')
  async deleteRole(@Param('id') id: string) {
    const role = await this.db.role.findUniqueOrThrow({ where: { id }, include: { _count: { select: { users: true } } } });
    if (role.isSystem || role._count.users) throw new BadRequestException('Role systeme ou encore attribue');
    await this.db.role.delete({ where: { id } });
    return { ok: true };
  }

  @Can('audit.read') @Get('audit')
  async audit(@Query() q: PageQuery) {
    const where = q.q ? { OR: [{ action: { contains: q.q, mode: 'insensitive' as const } }, { entity: { contains: q.q, mode: 'insensitive' as const } }, { userEmail: { contains: q.q, mode: 'insensitive' as const } }] } : {};
    const [items, total] = await Promise.all([this.db.auditLog.findMany({ where, orderBy: { createdAt: 'desc' }, ...paging(q) }), this.db.auditLog.count({ where })]);
    return paged(items, total, q);
  }
}

@Module({ imports: [AuthModule], controllers: [TeamController] })
export class TeamModule {}
