import { Module } from '@nestjs/common';
import { VideoProcessor } from './video.processor';
import { ProjectsModule } from '../projects/projects.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [ProjectsModule, EventsModule],
  providers: [VideoProcessor],
})
export class WorkerModule {}
