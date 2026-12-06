import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PageQuery {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ default: 24 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  limit: number = 24;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(120)
  q?: string;
}

export const paging = (p: { page: number; limit: number }) => ({ skip: (p.page - 1) * p.limit, take: p.limit });

export const paged = <T>(items: T[], total: number, p: { page: number; limit: number }) => ({
  items,
  total,
  page: p.page,
  limit: p.limit,
  pages: Math.max(1, Math.ceil(total / p.limit)),
});
