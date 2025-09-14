import { Module } from '@nestjs/common';
import { OrchestrateController } from './orchestrate.controller';
import { OrchestrateService } from './orchestrate.service';
import { StorageModule } from '../storage/storage.module';
import { PlannerModule } from '../planner/planner.module';
import { SchedulerModule } from '../scheduler/scheduler.module';

@Module({
  imports: [StorageModule, PlannerModule, SchedulerModule],
  controllers: [OrchestrateController],
  providers: [OrchestrateService],
  exports: [OrchestrateService],
})
export class OrchestrateModule {}
