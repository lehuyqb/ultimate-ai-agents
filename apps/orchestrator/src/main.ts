import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const configService = app.get(ConfigService);
  const port = configService.get('api.orchestratorPort') || 3001;
  
  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });
  
  // Global prefix
  app.setGlobalPrefix('v1');
  
  await app.listen(port);
  console.log(`Orchestrator running on port ${port}`);
}

bootstrap().catch((error) => {
  console.error('Failed to start Orchestrator:', error);
  process.exit(1);
});
