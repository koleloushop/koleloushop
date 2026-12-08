import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasskeysController } from './passkeys.controller';
import { PasskeysService } from './passkeys.service';
import { SessionsService } from './sessions.service';
import { TokensService } from './tokens.service';

@Module({
  controllers: [AuthController, PasskeysController],
  providers: [AuthService, SessionsService, TokensService, PasskeysService],
  exports: [AuthService, SessionsService, TokensService, PasskeysService],
})
export class AuthModule {}
