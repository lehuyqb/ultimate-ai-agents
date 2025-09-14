import { Module } from '@nestjs/common';
import { PlannerService } from './planner.service';
import { PromptFactoryModule } from '../prompt-factory/prompt-factory.module';
import { GuardrailsModule } from '../guardrails/guardrails.module';
import { InformationGatheringModule } from '../information-gathering/information-gathering.module';

@Module({
  imports: [PromptFactoryModule, GuardrailsModule, InformationGatheringModule],
  providers: [PlannerService],
  exports: [PlannerService],
})
export class PlannerModule {}
