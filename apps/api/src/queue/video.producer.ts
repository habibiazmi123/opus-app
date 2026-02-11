import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { VIDEO_QUEUE } from './queue.constants';

@Injectable()
export class VideoProducer {
  constructor(@InjectQueue(VIDEO_QUEUE) private videoQueue: Queue) {}

  async addProcessingJob(projectId: string, fileUrl: string) {
    return this.videoQueue.add('process-video', {
      projectId,
      fileUrl,
    });
  }
}
