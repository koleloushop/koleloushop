import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server';
import { IsObject, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Response } from 'express';
import { AuthUser, Client, ClientInfo, CurrentUser, Public } from '../../common/decorators';
import { PasskeysService } from './passkeys.service';

const strict = { default: { limit: 10, ttl: 60_000 } };

class PasskeyLoginDto {
  @ApiProperty() @IsString() @MaxLength(40) challengeId: string;
  @ApiProperty({ type: Object }) @IsObject() response: AuthenticationResponseJSON;
}

class PasskeyRegisterDto {
  @ApiProperty() @IsString() @MaxLength(40) challengeId: string;
  @ApiProperty({ type: Object }) @IsObject() response: RegistrationResponseJSON;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) name?: string;
}

class PasskeyNameDto {
  @ApiProperty() @IsString() @Length(1, 60) name: string;
}

@ApiTags('Authentification')
@Controller('auth/passkeys')
export class PasskeysController {
  constructor(private readonly passkeys: PasskeysService) {}

  @Public() @Throttle(strict) @HttpCode(200) @Post('login/options')
  loginOptions() {
    return this.passkeys.loginOptions();
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('login')
  login(@Body() dto: PasskeyLoginDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.passkeys.login(dto.challengeId, dto.response, client, res);
  }

  @ApiBearerAuth() @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.passkeys.list(user.id);
  }

  @ApiBearerAuth() @Throttle(strict) @HttpCode(200) @Post('register/options')
  registerOptions(@CurrentUser() user: AuthUser) {
    return this.passkeys.registerOptions(user.id);
  }

  @ApiBearerAuth() @Throttle(strict) @Post('register')
  register(@CurrentUser() user: AuthUser, @Body() dto: PasskeyRegisterDto, @ClientInfo() client: Client) {
    return this.passkeys.register(user.id, dto.challengeId, dto.response, dto.name, client);
  }

  @ApiBearerAuth() @Patch(':id')
  rename(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: PasskeyNameDto) {
    return this.passkeys.rename(user.id, id, dto.name);
  }

  @ApiBearerAuth() @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.passkeys.remove(user.id, id);
  }
}
