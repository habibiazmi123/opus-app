import { Module } from '@nestjs/common';
import { VideoService } from './video.service';
import { CaptionGenerator } from './caption.generator';
import { VideoWebhookController } from './video.controller';
import { ClipsModule } from '../clips/clips.module';
import { PrismaModule } from '../prisma/prisma.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [ClipsModule, PrismaModule, StorageModule],
  controllers: [VideoWebhookController],
  providers: [VideoService, CaptionGenerator],
  exports: [VideoService, CaptionGenerator],
})
export class VideoModule {}
