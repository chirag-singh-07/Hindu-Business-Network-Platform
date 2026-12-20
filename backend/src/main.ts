import type { Express, Request, Response, NextFunction } from 'express';
import { attachLive } from './modules/community/live';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { ensureSrvDnsInDevelopment } from './config/dns-fallback';

async function bootstrap(): Promise<void> {
  ensureSrvDnsInDevelopment(process.env.MONGODB_URI);
  const app = await NestFactory.create(AppModule, { bufferLogs: true, rawBody: true });
  const config = app.get(ConfigService);
  const env = config.getOrThrow<string>('NODE_ENV');
  const prefix = config.getOrThrow<string>('API_PREFIX');
  const port = config.getOrThrow<number>('PORT');
  const origins = config
    .getOrThrow<string>('CORS_ORIGINS')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  // The VPS proxy replaces X-Forwarded-For with its socket client.
  if (env === 'production' && config.get('BIND_HOST') === '127.0.0.1') {
    (app.getHttpAdapter().getInstance() as Express).set('trust proxy', 'loopback');
  }
  app.use(helmet());
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'private, no-store');
    next();
  });
  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    exposedHeaders: ['X-CSRF-Token'],
  });
  app.setGlobalPrefix(prefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (env !== 'production') {
    const options = new DocumentBuilder()
      .addBearerAuth()
      .setTitle('Hindu Business Network API')
      .setDescription('Versioned API for the Hindu Business Network platform')
      .setVersion('0.1.0')
      .build();
    SwaggerModule.setup(
      `${prefix}/docs`,
      app,
      SwaggerModule.createDocument(app, options),
    );
  }

  attachLive(app, prefix, origins);
  await app.listen(port, config.getOrThrow<string>('BIND_HOST'));
}

void bootstrap();
