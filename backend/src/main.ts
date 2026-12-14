import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Una plantilla de cotización lleva dos imágenes (logo y firma) de hasta 90 KB.
  app.useBodyParser('json', { limit: '300kb' });

  app.setGlobalPrefix('api/v1', {
    // El MCP y OAuth van en la raíz, donde los busca Claude.
    exclude: [
      'mcp',
      'oauth/register',
      'oauth/token',
      '.well-known/oauth-authorization-server',
    ],
  });
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim()),
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  // Documentación de la API en /api/docs (y el JSON en /api/docs-json).
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Debugploy CRM API')
    .setDescription(
      'API del CRM. Usuarios: `Authorization: Bearer <jwt>` (POST /auth/login). ' +
        'Integraciones: `Authorization: Bearer crm_<id>_<secreto>` (API Key).',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, () =>
    SwaggerModule.createDocument(app, swaggerConfig),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
