import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupDocs } from './docs.js';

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
    // El navegador recuerda el permiso 2 horas (lo máximo en Chrome) y no repite la consulta previa.
    maxAge: 7200,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.enableShutdownHooks();

  setupDocs(app);

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
