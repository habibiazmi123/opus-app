import { Controller, Post, Body, Logger, HttpException, HttpStatus } from '@nestjs/common';
import { VideoService } from './video.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('internal')
@Controller('internal/webhook')
export class VideoWebhookController {
  private readonly logger = new Logger(VideoWebhookController.name);

  constructor(private readonly videoService: VideoService) {}

  @Post('processing-complete')
  @ApiOperation({ summary: 'Webhook for AI Service to report processing completion' })
  @ApiResponse({ status: 200, description: 'Clips received and processing started' })
  async handleProcessingComplete(@Body() payload: any) {
    this.logger.log(`Received webhook for job ${payload.jobId}, project ${payload.projectId}`);
    this.logger.log(`Received ${payload.clips?.length || 0} clips`);

    try {
      // Trigger async processing of the received clips
      // We don't await this because we want to return 200 OK to the AI service immediately
      this.videoService.processGeneratedClips(payload.jobId, payload.projectId, payload.clips).catch(err => {
        this.logger.error(`Error processing clips for job ${payload.jobId}: ${err.message}`, err.stack);
      });

      return { success: true, message: 'Processing started' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Webhook handler error: ${errorMessage}`);
      throw new HttpException('Internal Server Error', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
