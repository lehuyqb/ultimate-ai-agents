import { Module } from '@nestjs/common';
import { OrchestrateController } from './orchestrate.controller';
import { OrchestrateService } from './orchestrate.service';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [WebSocketModule],
  controllers: [OrchestrateController],
  providers: [OrchestrateService],
  exports: [OrchestrateService],
})
export class OrchestrateModule {}
