/* Archivo principal */
import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupSwagger } from './swagger.js';

// Función principal para iniciar la aplicación NestJS
async function bootstrap() {
  // Crea una instancia de la aplicación NestJS a partir del módulo principal
  const app = await NestFactory.create(AppModule);

  setupSwagger(app); // Configura Swagger para la documentación de la API

  const allowedOrigins = (
    process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins });
  await app.listen(process.env.PORT ?? 3000, process.env.HOST ?? '127.0.0.1');
}
bootstrap();
