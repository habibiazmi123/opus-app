import { Injectable, Logger } from '@nestjs/common';
import ffmpeg from 'fluent-ffmpeg';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);

  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async processGeneratedClips(jobId: string, projectId: string, clips: any[]) {
    this.logger.log(`${jobId} Saving ${clips.length} clips for Project ${projectId}`);

    try {
        // 1. Validate Project Exists
        const project = await this.prisma.project.findUnique({
            where: { id: projectId }
        });

        if (!project) {
            this.logger.error(`Project ${projectId} not found`);
            return;
        }

        // 2. Save Each Clip
        for (const [index, clipData] of clips.entries()) {
            this.logger.log(`Saving clip ${index + 1}/${clips.length}: ${clipData.title}`);
            
            await this.prisma.clip.create({
                data: {
                    title: clipData.title || `Viral Clip ${index + 1}`,
                    description: clipData.explanation || '',
                    startTime: parseFloat(clipData.start_time),
                    endTime: parseFloat(clipData.end_time),
                    duration: parseFloat(clipData.end_time) - parseFloat(clipData.start_time),
                    videoUrl: clipData.videoUrl, // Use URL from AI Service
                    thumbnailUrl: clipData.thumbnailUrl || clipData.videoUrl, 
                    viralityScore: parseFloat(clipData.score) || 0,
                    hookScore: 0,
                    sentimentScore: 0,
                    engagementScore: 0,
                    transcript: clipData.explanation || 'Transcript not available',
                    captions: {},
                    aspectRatio: 'VERTICAL_9_16',
                    projectId: projectId
                }
            });
            
            this.logger.log(`Clip saved to DB: ${clipData.videoUrl}`);
        }
        
    } catch (error) {
         const errorMessage = error instanceof Error ? error.message : 'Unknown error';
         this.logger.error(`Error saving clips: ${errorMessage}`);
    }
  }

  async probe(filePath: string): Promise<ffmpeg.FfprobeData> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) return reject(err);
        resolve(metadata);
      });
    });
  }
}
