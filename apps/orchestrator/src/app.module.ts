import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PlannerModule } from './planner/planner.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { AggregatorModule } from './aggregator/aggregator.module';
import { StorageModule } from './storage/storage.module';
import { OrchestrateModule } from './orchestrate/orchestrate.module';
import { PromptFactoryModule } from './prompt-factory/prompt-factory.module';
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
    PlannerModule,
    SchedulerModule,
    AggregatorModule,
    StorageModule,
    OrchestrateModule,
    PromptFactoryModule,
  ],
})
export class AppModule {}
