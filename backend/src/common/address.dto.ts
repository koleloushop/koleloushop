import { BadRequestException } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { addressProblems } from './us-address';

const trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
const upper = () => Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value));

export class AddressDto {
  @ApiPropertyOptional() @IsOptional() @trim() @IsString() @MaxLength(40) label?: string;
  @ApiProperty() @trim() @IsString() @Length(1, 60) firstName: string;
  @ApiProperty() @trim() @IsString() @Length(1, 60) lastName: string;
  @ApiPropertyOptional() @IsOptional() @trim() @IsString() @MaxLength(80) company?: string;
  @ApiProperty() @trim() @IsString() @Length(3, 120) line1: string;
  @ApiPropertyOptional() @IsOptional() @trim() @IsString() @MaxLength(120) line2?: string;
  @ApiProperty() @trim() @IsString() @Length(2, 80) city: string;
  @ApiProperty({ example: 'TX' }) @upper() @IsString() @MaxLength(40) state: string;
  @ApiProperty({ example: '77002' }) @trim() @IsString() @Length(3, 12) zip: string;
  @ApiPropertyOptional({ default: 'US' }) @IsOptional() @upper() @IsString() @Length(2, 2) country?: string;
  @ApiProperty() @trim() @IsString() @Length(6, 30) phone: string;
  @ApiPropertyOptional() @IsOptional() @trim() @IsString() @MaxLength(300) instructions?: string;
}

export function cleanAddress(dto: AddressDto) {
  const a = {
    label: dto.label ?? null, firstName: dto.firstName, lastName: dto.lastName, company: dto.company ?? null,
    line1: dto.line1, line2: dto.line2 ?? null, city: dto.city, state: dto.state, zip: dto.zip,
    country: dto.country ?? 'US', phone: dto.phone, instructions: dto.instructions ?? null,
  };
  const problems = addressProblems(a);
  if (problems.length) throw new BadRequestException({ code: 'INVALID_ADDRESS', message: problems });
  return a;
}
export type CleanAddress = ReturnType<typeof cleanAddress>;
