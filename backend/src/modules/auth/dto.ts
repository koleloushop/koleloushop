import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';

const email = () => Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value));

export class EmailDto {
  @ApiProperty() @email() @IsEmail() @MaxLength(160) email: string;
  @ApiPropertyOptional() @IsOptional() @IsString() captchaToken?: string;
}

export class RegisterDto extends EmailDto {
  @ApiProperty({ minLength: 8 }) @IsString() @MinLength(8) @MaxLength(128) password: string;
  @ApiProperty() @IsString() @Length(1, 60) firstName: string;
  @ApiProperty() @IsString() @Length(1, 60) lastName: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 2) locale?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() marketingEmail?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) referralCode?: string;
}

export class CodeDto extends EmailDto {
  @ApiProperty() @IsString() @Length(6, 64) code: string;
}

export class LoginDto extends EmailDto {
  @ApiProperty() @IsString() @MaxLength(128) password: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) twoFactorCode?: string;
}

export class ResetPasswordDto extends CodeDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password: string;
}

export class OAuthDto {
  @ApiProperty() @IsString() @MaxLength(4096) idToken: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) firstName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) lastName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @Length(2, 2) locale?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20) twoFactorCode?: string;
}

export class TwoFactorCodeDto {
  @ApiProperty() @IsString() @Length(6, 20) code: string;
}

export class DisableTwoFactorDto extends TwoFactorCodeDto {
  /** absent pour un compte cree avec Google, Apple ou une passkey (pas de mot de passe) */
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(128) password?: string;
}
