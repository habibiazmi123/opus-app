import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { VIDEO_QUEUE } from './queue.constants';
import { Logger } from '@nestjs/common';
import { ProjectsService } from '../projects/projects.service';
import { ProcessingStatus } from '@viralclip/shared';
import { EventsGateway } from '../events/events.gateway';

@Processor(VIDEO_QUEUE)
export class VideoProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessor.name);

  constructor(
    private projectsService: ProjectsService,
    private eventsGateway: EventsGateway,
  ) {
    super();
  }

  async process(job: Job<{ projectId: string; fileUrl: string }, any, string>): Promise<any> {
    this.logger.log(`Processing job ${job.id} for project ${job.data.projectId}`);
    
    // Simulate processing steps for MVP since AI service isn't connected yet
    const { projectId } = job.data;

    try {
        await this.sleep(10000);

        // 1. Update status to DOWNLOADING
        await this.updateStatus(projectId, ProcessingStatus.DOWNLOADING, 20, 'Downloading video...');
        await this.sleep(2000);

        // 2. Update status to TRANSCRIBING
        await this.updateStatus(projectId, ProcessingStatus.TRANSCRIBING, 40, 'Transcribing audio...');
        await this.sleep(3000);

        // 3. Update status to ANALYZING
        await this.updateStatus(projectId, ProcessingStatus.ANALYZING, 60, 'Analyzing content...');
        await this.sleep(3000);

        // 4. Update status to GENERATING_CLIPS
        await this.updateStatus(projectId, ProcessingStatus.GENERATING_CLIPS, 80, 'Generating clips...');
        await this.sleep(2000);

        // 5. Update status to COMPLETED
        await this.updateStatus(projectId, ProcessingStatus.COMPLETED, 100, 'Processing complete!');
        
        this.logger.log(`Job ${job.id} completed`);
    } catch (error) {
        this.logger.error(`Job ${job.id} failed`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await this.updateStatus(projectId, ProcessingStatus.FAILED, 0, errorMessage);
    }
  }

  private async updateStatus(projectId: string, status: ProcessingStatus, progress: number, message?: string) {
      const project = await this.projectsService.updateStatus(projectId, status, progress);
      this.eventsGateway.emitProjectUpdate(projectId, { status, progress, message: message || '' }, project.userId);
  }
  
  private sleep(ms: number) {
      return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
