import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsObject, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Response } from 'express';
import { AuthUser, Can, CurrentUser } from '../../common/decorators';
import { slugify } from '../../common/i18n';
import { json } from '../../common/json';
import { PageQuery } from '../../common/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../core/storage.service';
import { MAX_UPLOAD, MediaService } from './media.service';
import { RecipeDto } from './recipe';
import { VIDEO_CHUNK_MAX_BYTES, VIDEO_MAX_BYTES, VIDEO_MIME, VideoUploadService } from './video-upload.service';

export const UploadFile = () => FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD, files: 1 } });

class ProcessDto {
  @ApiProperty() @IsArray() @ArrayMaxSize(100) @IsString({ each: true }) mediaIds: string[];
  @ApiProperty() @ValidateNested() @Type(() => RecipeDto) recipe: RecipeDto;
}
class PreviewDto {
  @ApiProperty() @ValidateNested() @Type(() => RecipeDto) recipe: RecipeDto;
}
class RevertDto {
  @ApiPropertyOptional({ description: 'vide : revenir a la photo originale' }) @IsOptional() @IsString() historyId?: string;
}
class MediaDto {
  @ApiPropertyOptional() @IsOptional() @IsObject() alt?: Record<string, string>;
  @ApiPropertyOptional() @IsOptional() @IsString() folderId?: string | null;
}
class FolderDto {
  @ApiProperty() @IsString() @MaxLength(60) name: string;
  @ApiPropertyOptional() @IsOptional() @IsString() parentId?: string | null;
}
class FrameDto {
  @ApiPropertyOptional() @IsOptional() @IsObject() name?: Record<string, string>;
  @ApiPropertyOptional() @IsOptional() @IsIn(['line', 'passepartout', 'arch', 'polaroid', 'showcase', 'holiday']) style?: string;
  @ApiPropertyOptional() @IsOptional() @IsObject() config?: Record<string, string>;
  @ApiPropertyOptional() @IsOptional() isActive?: boolean;
}
/** Un morceau d'une vidéo envoyée en plusieurs fois (multipart : champ « chunk ») */
class VideoChunkDto {
  @Matches(/^[a-z0-9-]{8,64}$/) uploadId!: string;
  @Type(() => Number) @IsInt() @Min(0) index!: number;
  @Type(() => Number) @IsInt() @Min(1) @Max(Math.ceil(VIDEO_MAX_BYTES / VIDEO_CHUNK_MAX_BYTES)) total!: number;
  @IsString() @MaxLength(200) name!: string;
  @IsIn(Object.keys(VIDEO_MIME)) mimeType!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(VIDEO_MAX_BYTES) size!: number;
}
class PhotoQuery {
  @IsIn(['return', 'review', 'message']) kind: 'return' | 'review' | 'message';
}

@ApiTags('Admin - Mediatheque et studio photo')
@ApiBearerAuth()
@Controller('admin/media')
export class MediaController {
  constructor(private readonly media: MediaService, private readonly db: PrismaService, private readonly storage: StorageService, private readonly videos: VideoUploadService) {}

  @Can('media.manage') @Get()
  list(@Query() q: PageQuery, @Query('folderId') folderId?: string, @Query('trash') trash?: string, @Query('unused') unused?: string) {
    return this.media.list(q, { folderId, trash: !!trash, unused: !!unused });
  }

  @Can('media.manage') @Post()
  @ApiConsumes('multipart/form-data') @UseInterceptors(UploadFile())
  upload(@UploadedFile() file: Express.Multer.File, @CurrentUser() u: AuthUser, @Query('folderId') folderId?: string, @Query('auto') auto?: string) {
    // ?auto=1 : detourage, fond blanc, ombre douce, lumiere et cadrage carre en une seule etape
    const recipe: RecipeDto | undefined = auto ? { removeBackground: true, background: { type: 'white' }, adjust: { auto: true }, shadow: true, aspect: '1:1', padding: 9 } : undefined;
    return this.media.upload(file, u.id, { folderId, recipe, background: true });
  }

  /** Vidéo (accueil, fiche produit…) envoyée par morceaux de 4 Mo ; le dernier morceau renvoie l'URL publique. */
  @Can('media.manage') @Post('videos/chunk') @HttpCode(200)
  @Throttle({ default: { limit: 400, ttl: 60_000 } })
  @ApiConsumes('multipart/form-data') @UseInterceptors(FileInterceptor('chunk', { limits: { fileSize: VIDEO_CHUNK_MAX_BYTES, files: 1 } }))
  uploadVideoChunk(@UploadedFile() chunk: Express.Multer.File, @Body() dto: VideoChunkDto) { return this.videos.receiveChunk(chunk, dto); }

  @Can('media.manage') @Post('process')
  process(@Body() dto: ProcessDto, @CurrentUser() u: AuthUser) { return this.media.apply(dto.mediaIds, dto.recipe, u.id); }

  @Can('media.manage') @Get('folders')
  folders() { return this.db.mediaFolder.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { media: true } } } }); }
  @Can('media.manage') @Post('folders') addFolder(@Body() dto: FolderDto) { return this.db.mediaFolder.create({ data: dto }); }
  @Can('media.manage') @Patch('folders/:id') editFolder(@Param('id') id: string, @Body() dto: FolderDto) {
    if (dto.parentId === id) throw new BadRequestException('Dossier parent invalide');
    return this.db.mediaFolder.update({ where: { id }, data: dto });
  }
  @Can('media.manage') @Delete('folders/:id') removeFolder(@Param('id') id: string) { return this.db.mediaFolder.delete({ where: { id } }); }

  @Can('media.manage') @Get('frames')
  async frames() {
    const rows = await this.db.frame.findMany({ orderBy: { position: 'asc' } });
    return rows.map((f) => ({ ...f, imageKey: undefined, custom: !!f.imageKey }));
  }

  @Can('media.manage') @Post('frames')
  @ApiConsumes('multipart/form-data') @UseInterceptors(UploadFile())
  async addFrame(@UploadedFile() file: Express.Multer.File, @Query('name') name: string) {
    const type = await this.media.sniff(file);
    if (type.ext !== 'png') throw new BadRequestException('Le cadre doit etre un PNG avec transparence');
    const key = `private/frames/${Date.now().toString(36)}.png`;
    await this.storage.put(key, file.buffer, 'image/png');
    const label = (name || file.originalname.replace(/\.png$/i, '')).slice(0, 60);
    return this.db.frame.create({ data: { key: `${slugify(label)}-${Date.now().toString(36)}`, name: { fr: label, en: label, es: label }, style: 'custom', imageKey: key, position: 50 } });
  }

  @Can('media.manage') @Post('frames/styled')
  addStyled(@Body() dto: FrameDto) {
    if (!dto.name || !dto.style) throw new BadRequestException('name et style sont requis');
    const label = dto.name.fr ?? Object.values(dto.name)[0];
    return this.db.frame.create({ data: { key: `${slugify(label)}-${Date.now().toString(36)}`, name: dto.name, style: dto.style, config: json(dto.config ?? {}), position: 40 } });
  }

  @Can('media.manage') @Patch('frames/:id')
  editFrame(@Param('id') id: string, @Body() dto: FrameDto) {
    return this.db.frame.update({ where: { id }, data: { name: dto.name, config: dto.config ? json(dto.config) : undefined, isActive: dto.isActive } });
  }

  @Can('media.manage') @Delete('frames/:id')
  async removeFrame(@Param('id') id: string) {
    const frame = await this.db.frame.findUniqueOrThrow({ where: { id } });
    if (frame.isSystem) throw new BadRequestException('Les cadres integres se desactivent mais ne se suppriment pas');
    if (frame.imageKey) await this.storage.remove(frame.imageKey);
    return this.db.frame.delete({ where: { id } });
  }

  @Can('media.manage') @Get(':id') get(@Param('id') id: string) { return this.media.get(id); }

  @Can('media.manage') @Get(':id/original')
  async original(@Param('id') id: string, @Res() res: Response) {
    const file = await this.media.file(id);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${file.name}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.data);
  }

  @Can('media.manage') @Post(':id/preview') preview(@Param('id') id: string, @Body() dto: PreviewDto) { return this.media.preview(id, dto.recipe); }
  @Can('media.manage') @Post(':id/revert') revert(@Param('id') id: string, @Body() dto: RevertDto, @CurrentUser() u: AuthUser) { return this.media.revert(id, dto.historyId, u.id); }
  @Can('media.manage') @Patch(':id') update(@Param('id') id: string, @Body() dto: MediaDto) { return this.media.update(id, dto); }
  @Can('media.manage') @Delete(':id') trash(@Param('id') id: string) { return this.media.trash(id); }
  @Can('media.manage') @Post(':id/restore') restore(@Param('id') id: string) { return this.media.trash(id, true); }
  @Can('media.manage') @Delete(':id/purge') purge(@Param('id') id: string) { return this.media.purge(id); }
}

@ApiTags('Mon compte')
@ApiBearerAuth()
@Controller('me/photos')
export class CustomerPhotoController {
  constructor(private readonly media: MediaService) {}

  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post() @ApiConsumes('multipart/form-data') @UseInterceptors(UploadFile())
  upload(@UploadedFile() file: Express.Multer.File, @CurrentUser() u: AuthUser, @Query() q: PhotoQuery) {
    return this.media.customerPhoto(file, u.id, q.kind);
  }
}
