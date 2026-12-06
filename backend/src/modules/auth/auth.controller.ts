import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthUser, Client, ClientInfo, CurrentUser, Public } from '../../common/decorators';
import { AuthService } from './auth.service';
import { CodeDto, DisableTwoFactorDto, EmailDto, LoginDto, OAuthDto, RegisterDto, ResetPasswordDto, TwoFactorCodeDto } from './dto';
import { REFRESH_COOKIE, SessionsService } from './sessions.service';

const strict = { default: { limit: 8, ttl: 60_000 } };

/** Protection CSRF des routes a cookie : un en-tete personnalise impose le controle CORS du navigateur. */
function requireAjax(req: Request) {
  if (!req.headers['x-requested-with']) throw new UnauthorizedException({ code: 'CSRF', message: 'En-tete X-Requested-With manquant' });
}

@ApiTags('Authentification')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly sessions: SessionsService) {}

  @Public() @Throttle(strict) @Post('register')
  register(@Body() dto: RegisterDto, @ClientInfo() client: Client) {
    return this.auth.register(dto, client);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('verify-email')
  verify(@Body() dto: CodeDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.verifyEmail(dto, client, res);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('resend-code')
  resend(@Body() dto: EmailDto) {
    return this.auth.resendVerification(dto.email);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('login')
  login(@Body() dto: LoginDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(dto, client, res);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('oauth/google')
  google(@Body() dto: OAuthDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.oauth('google', dto, client, res);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('oauth/apple')
  apple(@Body() dto: OAuthDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.oauth('apple', dto, client, res);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('magic-link')
  magic(@Body() dto: EmailDto, @ClientInfo() client: Client) {
    return this.auth.magicLink(dto.email, dto.captchaToken, client.ip);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('magic-link/consume')
  consume(@Body() dto: CodeDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.consumeMagic(dto, client, res);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('forgot-password')
  forgot(@Body() dto: EmailDto, @ClientInfo() client: Client) {
    return this.auth.forgotPassword(dto.email, dto.captchaToken, client.ip);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('reset-password')
  reset(@Body() dto: ResetPasswordDto) {
    return this.auth.resetPassword(dto);
  }

  @Public() @Throttle(strict) @HttpCode(200) @Post('accept-invite')
  invite(@Body() dto: ResetPasswordDto, @ClientInfo() client: Client, @Res({ passthrough: true }) res: Response) {
    return this.auth.acceptInvite(dto, client, res);
  }

  @Public() @HttpCode(200) @Post('refresh')
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    requireAjax(req);
    return this.sessions.refresh(req.cookies?.[REFRESH_COOKIE], res);
  }

  @HttpCode(200) @Post('logout')
  async logout(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revoke(user.sessionId, user.id);
    this.sessions.clear(res);
    return { message: 'A bientot' };
  }

  @HttpCode(200) @Post('2fa/setup')
  setup(@CurrentUser() user: AuthUser) {
    return this.auth.setupTwoFactor(user.id);
  }

  @Throttle(strict) @HttpCode(200) @Post('2fa/enable')
  enable(@CurrentUser() user: AuthUser, @Body() dto: TwoFactorCodeDto) {
    return this.auth.enableTwoFactor(user.id, dto.code);
  }

  @Throttle(strict) @HttpCode(200) @Post('2fa/disable')
  disable(@CurrentUser() user: AuthUser, @Body() dto: DisableTwoFactorDto) {
    return this.auth.disableTwoFactor(user.id, dto.password, dto.code);
  }
}
