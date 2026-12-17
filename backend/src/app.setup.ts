import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { join } from 'node:path';
import { AllExceptionsFilter } from './common/filters';
import { env } from './config/env';
import { StorageService } from './modules/core/storage.service';

/** Reglages HTTP partages par le serveur et les tests de bout en bout. */
export function setupApp(app: NestExpressApplication) {
  const e = env();
  app.set('trust proxy', e.TRUST_PROXY);
  app.setGlobalPrefix('v1');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: e.SWAGGER_ENABLED ? false : undefined }));
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '2mb' });
  app.enableCors({ origin: e.CORS_ORIGINS.split(',').map((s) => s.trim()), credentials: true, exposedHeaders: ['Content-Disposition'] });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  if (e.STORAGE_DRIVER === 'local') app.use('/files', express.static(join(StorageService.localRoot(), 'public'), { maxAge: '30d', immutable: true, index: false }));
  // Logos et icônes d'origine (livrés avec l'API) : les adresses /files/brand/... enregistrées dans les réglages au démarrage
  // continuent de répondre même quand les fichiers ne sont plus sur le disque (passage au stockage S3/R2, redéploiement).
  app.use('/files/brand', express.static(join(process.cwd(), 'assets', 'brand'), { maxAge: '1d', index: false }));
  app.enableShutdownHooks();
  if (e.SWAGGER_ENABLED) {
    const config = new DocumentBuilder().setTitle('KoLelouShop API').setDescription('Boutique en ligne : catalogue, commandes, expeditions, administration.').setVersion('1.0').addBearerAuth().build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
  }
  return app;
}
