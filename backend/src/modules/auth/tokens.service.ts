import { BadRequestException, Injectable } from '@nestjs/common';
import { TokenPurpose } from '@prisma/client';
import { numericCode, safeEqual, sha256 } from '../../common/crypto';
import { PrismaService } from '../../prisma/prisma.service';

/** Codes a usage unique (verification, mot de passe, lien de connexion, invitation). */
@Injectable()
export class TokensService {
  constructor(private readonly db: PrismaService) {}

  async issue(userId: string, purpose: TokenPurpose, minutes: number, code = numericCode(6)) {
    await this.db.verificationToken.updateMany({ where: { userId, purpose, usedAt: null }, data: { usedAt: new Date() } });
    await this.db.verificationToken.create({
      data: { userId, purpose, codeHash: sha256(`${userId}:${code}`), expiresAt: new Date(Date.now() + minutes * 60_000) },
    });
    return code;
  }

  async consume(userId: string, purpose: TokenPurpose, code: string) {
    const invalid = () => new BadRequestException({ code: 'INVALID_CODE', message: 'Code incorrect ou expire' });
    const token = await this.db.verificationToken.findFirst({ where: { userId, purpose, usedAt: null }, orderBy: { createdAt: 'desc' } });
    if (!token || token.expiresAt < new Date() || token.attempts >= 5) throw invalid();
    if (!safeEqual(token.codeHash, sha256(`${userId}:${code.trim()}`))) {
      await this.db.verificationToken.update({ where: { id: token.id }, data: { attempts: { increment: 1 } } });
      throw invalid();
    }
    const claimed = await this.db.verificationToken.updateMany({ where: { id: token.id, usedAt: null }, data: { usedAt: new Date() } });
    if (!claimed.count) throw invalid();
  }
}
