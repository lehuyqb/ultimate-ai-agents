import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OrchestrateModule } from './orchestrate/orchestrate.module';
import { WebSocketModule } from './websocket/websocket.module';
import { PromptsModule } from './prompts/prompts.module';
import { ConversationModule } from './conversation/conversation.module';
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
    OrchestrateModule,
    WebSocketModule,
    PromptsModule,
    ConversationModule,
  ],
})
export class AppModule {}
