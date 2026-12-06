import './config/load-env';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/** Processus separe pour les taches de fond (images, e-mails, taches planifiees). */
async function bootstrap() {
  process.env.KLS_ROLE = 'worker';
  const app = await NestFactory.createApplicationContext(AppModule);
  app.enableShutdownHooks();
  Logger.log('Worker pret', 'KoLelouShop');
}
void bootstrap();
