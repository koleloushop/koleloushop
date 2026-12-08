import './config/load-env';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';
import { env, productionWarnings } from './config/env';

async function bootstrap() {
  const e = env();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  setupApp(app);
  await app.listen(e.PORT, '0.0.0.0');
  for (const w of productionWarnings(e)) Logger.warn(w, 'Production');
  Logger.log(`API prete : ${e.API_URL}/v1${e.SWAGGER_ENABLED ? ` — documentation : ${e.API_URL}/docs` : ''}`, 'KoLelouShop');
}
void bootstrap();
