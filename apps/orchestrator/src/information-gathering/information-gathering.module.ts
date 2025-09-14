import { Module } from '@nestjs/common';
import { InformationGatheringService } from './information-gathering.service';

@Module({
  providers: [InformationGatheringService],
  exports: [InformationGatheringService],
})
export class InformationGatheringModule {}
