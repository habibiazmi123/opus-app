import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { VIDEO_QUEUE } from './queue.constants';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectsService } from '../projects/projects.service';
import { ProcessingStatus } from '@viralclip/shared';
import { EventsGateway } from '../events/events.gateway';

@Processor(VIDEO_QUEUE)
export class VideoProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessor.name);
  private readonly aiServiceUrl: string;

  constructor(
    private projectsService: ProjectsService,
    private eventsGateway: EventsGateway,
    private configService: ConfigService,
  ) {
    super();
    this.aiServiceUrl = this.configService.get('AI_SERVICE_URL', 'http://localhost:8000');
  }

  async process(job: Job<{ projectId: string; fileUrl: string }, any, string>): Promise<any> {
    this.logger.log(`Processing job ${job.id} for project ${job.data.projectId}`);
    
    const { projectId, fileUrl } = job.data;

    try {
        // 1. Start Processing via AI Service
        this.logger.log(`Initiating processing on AI Service for project ${projectId}`);
        const startResponse = await fetch(`${this.aiServiceUrl}/api/v1/process`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                video_url: fileUrl,
                project_id: projectId
            })
        });

        if (!startResponse.ok) {
            throw new Error(`Failed to start processing: ${startResponse.statusText}`);
        }

        const startData = await startResponse.json() as { job_id: string, status: string };
        const aiJobId = startData.job_id;
        this.logger.log(`AI Service started job ${aiJobId}`);

        // 2. Poll for updates
        let isCompleted = false;
        let lastStatus = '';
        
        while (!isCompleted) {
            await this.sleep(2000); // Poll every 2 seconds

            try {
                const statusResponse = await fetch(`${this.aiServiceUrl}/api/v1/process/${aiJobId}`);
                
                if (!statusResponse.ok) {
                    this.logger.warn(`Failed to poll status: ${statusResponse.statusText}`);
                    continue;
                }

                const statusData = await statusResponse.json() as { 
                    status: string; 
                    progress: number; 
                    message?: string;
                    error?: string;
                };

                // Update local status if changed or progress updated
                if (statusData.status !== lastStatus || statusData.progress % 10 === 0) {
                     // Map Python status to Shared Enum if necessary, or ensure they match
                     // Assuming they match broadly or we map them here
                     const mappedStatus = this.mapStatus(statusData.status);
                     
                     if (mappedStatus) {
                         await this.updateStatus(
                             projectId, 
                             mappedStatus, 
                             statusData.progress, 
                             statusData.message
                         );
                     }
                     lastStatus = statusData.status;
                }

                if (statusData.status === 'COMPLETED') {
                    isCompleted = true;
                    this.logger.log(`Job ${job.id} completed successfully`);
                } else if (statusData.status === 'FAILED') {
                    throw new Error(statusData.error || 'AI Processing Failed');
                }

            } catch (pollError: any) {
                // Check for Prisma "Record Not Found" error
                if (pollError.code === 'P2025') {
                    this.logger.warn(`Project ${projectId} not found (likely deleted). Stopping polling.`);
                    isCompleted = true; // Stop the loop
                    break;
                }

                this.logger.error(`Polling error: ${pollError}`);
                // Don't crash immediately on poll error, maybe retry
            }
        }
    } catch (error: any) {
        // If we stopped because of P2025, we shouldn't try to update status again (it would fail again)
        if (error.code === 'P2025') {
            return; // Exit gracefully
        }

        this.logger.error(`Job ${job.id} failed`, error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await this.updateStatus(projectId, ProcessingStatus.FAILED, 0, errorMessage);
        throw error; // Rethrow to mark job as failed in BullMQ
    }
  }

  private mapStatus(aiStatus: string): ProcessingStatus | null {
      // Map AI service string status to ProcessingStatus enum
      // Based on shared/index.ts: QUEUED, DOWNLOADING, TRANSCRIBING, ANALYZING, GENERATING_CLIPS, RENDERING, COMPLETED, FAILED
      switch (aiStatus) {
          case 'QUEUED': return ProcessingStatus.QUEUED;
          case 'DOWNLOADING': return ProcessingStatus.DOWNLOADING;
          case 'TRANSCRIBING': return ProcessingStatus.TRANSCRIBING;
          case 'ANALYZING': return ProcessingStatus.ANALYZING;
          case 'GENERATING_CLIPS': return ProcessingStatus.GENERATING_CLIPS;
          case 'RENDERING': return ProcessingStatus.RENDERING;
          case 'COMPLETED': return ProcessingStatus.COMPLETED;
          case 'FAILED': return ProcessingStatus.FAILED;
          default: return null;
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
