import { Module } from '@nestjs/common';
import { PromptsController } from './prompts.controller';
import { OrchestrateModule } from '../orchestrate/orchestrate.module';

@Module({
  imports: [OrchestrateModule],
  controllers: [PromptsController],
})
export class PromptsModule {}
