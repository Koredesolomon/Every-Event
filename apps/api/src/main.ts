import fastifyCookie from '@fastify/cookie';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';

try {
  process.loadEnvFile(new URL('../../../.env', import.meta.url));
} catch {
  // No .env file: settings must come from the environment.
}

async function bootstrap() {
  // On Vercel the public path arrives unchanged (/api/events). Our routes have no prefix, so drop it.
  // Calls from the web service use the internal address without /api and pass straight through.
  const adapter = new FastifyAdapter({ rewriteUrl: (req: { url?: string }) => (req.url ?? '/').replace(/^\/api(?=\/|\?|$)/, '') || '/' });
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, adapter);
  await app.register(fastifyCookie);
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true });
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 4000, '0.0.0.0');
}
await bootstrap();
