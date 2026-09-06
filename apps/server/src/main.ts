import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { json, urlencoded } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  app.use(json({ limit: '50mb' }));
  app.use(urlencoded({ extended: true, limit: '50mb' }));
  app.enableCors();
  
  await app.listen(3333);
  Logger.log('🚀 Server running on http://localhost:3333/graphql');
  Logger.log(`🔐 JWT_SECRET loaded: ${process.env.JWT_SECRET ? 'YES' : 'NO'}`);
  Logger.log(`🔐 JWT_SECRET length: ${process.env.JWT_SECRET?.length || 0}`);
}
bootstrap();