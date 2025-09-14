import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { RunsRepository } from './runs.repository';

@Module({
  providers: [PrismaService, RunsRepository],
  exports: [PrismaService, RunsRepository],
})
export class StorageModule {}
