import { Module } from '@nestjs/common';
import { PromptFactoryService } from './prompt-factory.service';
import { PromptFactoryController } from './prompt-factory.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [PromptFactoryController],
  providers: [PromptFactoryService],
  exports: [PromptFactoryService],
})
export class PromptFactoryModule {}
