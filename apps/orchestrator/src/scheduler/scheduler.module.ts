import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { StorageModule } from '../storage/storage.module';
import { CommunicationModule } from '../communication/communication.module';
import { AggregatorModule } from '../aggregator/aggregator.module';

@Module({
  imports: [StorageModule, CommunicationModule, AggregatorModule],
  providers: [SchedulerService],
  exports: [SchedulerService],
})
export class SchedulerModule {}
