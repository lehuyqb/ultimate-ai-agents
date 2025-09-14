import { Module } from '@nestjs/common';
import { ResearcherProcessor } from './worker.processor';
import { WriterProcessor } from './writer.processor';
import { CriticProcessor } from './critic.processor';
import { MarketerProcessor } from './marketer.processor';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [ResearcherProcessor, WriterProcessor, CriticProcessor, MarketerProcessor],
  exports: [ResearcherProcessor, WriterProcessor, CriticProcessor, MarketerProcessor],
})
export class WorkerModule {}
