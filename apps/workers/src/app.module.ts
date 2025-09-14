import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WorkerModule } from './worker/worker.module';
import { 
  envConfig, 
  databaseConfig, 
  redisConfig, 
  openaiConfig, 
  systemConfig, 
  loggingConfig, 
  apiConfig 
} from '@ultimate-ai-agents/config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        envConfig,
        databaseConfig,
        redisConfig,
        openaiConfig,
        systemConfig,
        loggingConfig,
        apiConfig,
      ],
    }),
    WorkerModule,
  ],
})
export class AppModule {}
