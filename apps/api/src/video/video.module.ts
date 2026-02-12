import { Module } from '@nestjs/common';
import { VideoService } from './video.service';
import { CaptionGenerator } from './caption.generator';

@Module({
  providers: [VideoService, CaptionGenerator],
  exports: [VideoService, CaptionGenerator],
})
export class VideoModule {}
