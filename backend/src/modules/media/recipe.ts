import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';

const HEX = /^#[0-9a-fA-F]{6}$/;
export const ASPECTS: Record<string, number> = { '1:1': 1, '4:5': 4 / 5, '3:4': 3 / 4, '4:3': 4 / 3, '16:9': 16 / 9 };

export class CropDto {
  @IsNumber() @Min(0) @Max(1) x: number;
  @IsNumber() @Min(0) @Max(1) y: number;
  @IsNumber() @Min(0.05) @Max(1) width: number;
  @IsNumber() @Min(0.05) @Max(1) height: number;
}
export class BackgroundDto {
  @IsIn(['original', 'white', 'color', 'gradient', 'scene', 'transparent']) type: 'original' | 'white' | 'color' | 'gradient' | 'scene' | 'transparent';
  @IsOptional() @Matches(HEX) color?: string;
  @IsOptional() @Matches(HEX) color2?: string;
  @IsOptional() @IsIn(['studio', 'blush', 'marble', 'wood', 'night']) scene?: string;
}
export class AdjustDto {
  @IsOptional() @IsBoolean() auto?: boolean;
  @IsOptional() @IsInt() @Min(-50) @Max(50) brightness?: number;
  @IsOptional() @IsInt() @Min(-50) @Max(50) contrast?: number;
  @IsOptional() @IsInt() @Min(-100) @Max(100) saturation?: number;
  @IsOptional() @IsInt() @Min(0) @Max(100) sharpness?: number;
}
export class BadgeDto {
  @IsString() @MaxLength(24) text: string;
  @IsOptional() @Matches(HEX) color?: string;
  @IsOptional() @IsIn(['top-left', 'top-right', 'bottom-left', 'bottom-right']) position?: string;
}

/** Recette de retouche : non destructive, l'original n'est jamais modifie. */
export class RecipeDto {
  @ApiPropertyOptional({ enum: [0, 90, 180, 270] }) @IsOptional() @IsIn([0, 90, 180, 270]) rotate?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() flip?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(-15) @Max(15) straighten?: number;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => CropDto) crop?: CropDto;
  @ApiPropertyOptional() @IsOptional() @IsIn(Object.keys(ASPECTS)) aspect?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() removeBackground?: boolean;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => BackgroundDto) background?: BackgroundDto;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => AdjustDto) adjust?: AdjustDto;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shadow?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(30) padding?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() frameId?: string;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => BadgeDto) badge?: BadgeDto;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() watermark?: boolean;
}
