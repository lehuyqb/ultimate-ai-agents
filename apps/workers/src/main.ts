import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  const port = configService.get('api.workerResearcherPort') || 3002;
  
  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });
  
  // Global prefix
  app.setGlobalPrefix('v1');
  
  await app.listen(port);
  console.log(`Multi-Worker (Researcher, Writer, Critic) running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start Multi-Worker:', error);
  process.exit(1);
});
