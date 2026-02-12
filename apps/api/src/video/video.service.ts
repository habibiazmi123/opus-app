import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import ffmpeg from 'fluent-ffmpeg';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  async processGeneratedClips(jobId: string, projectId: string, clips: any[]) {
    this.logger.log(`${jobId} Start processing ${clips.length} clips for Project ${projectId}`);

    try {
        // 1. Fetch Source Video
        const project = await this.prisma.project.findUnique({
            where: { id: projectId }
        });

        if (!project || !project.videoUrl) {
            this.logger.error(`Project ${projectId} not found or missing video URL`);
            return;
        }

        // Ideally we download the video from S3 to a temp folder here
        // const videoPath = await this.storageService.download(project.videoUrl);
        // For local development MVP, we assume videoUrl matches a local path or accessible URL that ffmpeg handles
        // If Dockerized, ensure paths are mapped. 
        // For this step, we'll assume project.videoUrl is accessible.
        const inputPath = project.videoUrl;

        // 2. Process Each Clip
        for (const [index, clipData] of clips.entries()) {
            this.logger.log(`Processing clip ${index + 1}/${clips.length}: ${clipData.title}`);
            
            // Create a temporary output path
            const outputFilename = `clip_${projectId}_${index}_${Date.now()}.mp4`;
            const outputPath = path.join('/tmp', outputFilename); // Ensure /tmp exists or use standard temp dir

            // Convert timestamps to seconds (AI might return strings or numbers)
            await this.processClip(inputPath, outputPath, {
                startTime: parseFloat(clipData.start_time),
                duration: parseFloat(clipData.end_time) - parseFloat(clipData.start_time),
                // crop: clipData.crop // TODO: AI Service needs to return crop coordinates
            });

            // 3. Upload to S3 (MinIO)
            const fileBuffer = fs.readFileSync(outputPath);
            // bucketClips defaults to 'clips', ensure config matches
            // We use 'clips' bucket for clips
            const s3Url = await this.storageService.uploadFile('clips', outputFilename, fileBuffer, 'video/mp4');

            // 4. Save to DB
            // Map AI generic 'score' to 'viralityScore'
            await this.prisma.clip.create({
                data: {
                    title: clipData.title || `Viral Clip ${index + 1}`,
                    description: clipData.explanation || '',
                    startTime: parseFloat(clipData.start_time),
                    endTime: parseFloat(clipData.end_time),
                    duration: parseFloat(clipData.end_time) - parseFloat(clipData.start_time),
                    videoUrl: s3Url, 
                    thumbnailUrl: s3Url, // Use video URL as thumb for now
                    viralityScore: parseFloat(clipData.score) || 0,
                    hookScore: 0,
                    sentimentScore: 0,
                    engagementScore: 0,
                    transcript: clipData.explanation || 'Transcript not available', // Placeholder
                    captions: {}, // Placeholder
                    aspectRatio: 'VERTICAL_9_16', // Default
                    projectId: projectId
                }
            });
            
            this.logger.log(`Clip saved to DB and MinIO: ${s3Url}`);
            
            // Cleanup temp file
            try {
                fs.unlinkSync(outputPath);
            } catch (cleanupErr) {
                const msg = cleanupErr instanceof Error ? cleanupErr.message : 'Unknown error';
                this.logger.warn(`Failed to delete temp file ${outputPath}: ${msg}`);
            }
        }
        
    } catch (error) {
         const errorMessage = error instanceof Error ? error.message : 'Unknown error';
         this.logger.error(`Error processing clips: ${errorMessage}`);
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

  async processClip(
    inputPath: string,
    outputPath: string,
    options: {
      startTime: number;
      duration: number;
      crop?: { x: number; y: number; w: number; h: number };
      captionPath?: string;
    },
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      let command = ffmpeg(inputPath);

      // 1. Cut (Time range)
      command.setStartTime(options.startTime).setDuration(options.duration);

      // 2. Crop (Smart Crop)
      if (options.crop) {
        // fluent-ffmpeg crop filter: crop=w:h:x:y
        // We receive normalized coordinates (0-1), need to convert to pixels
        // But fluent-ffmpeg can handle 'iw' (input width) and 'ih' (input height) references
        // crop=iw*w:ih*h:iw*x:ih*y
        const { x, y, w, h } = options.crop;
        command.videoFilters(`crop=iw*${w}:ih*${h}:iw*${x}:ih*${y}`);
      }

      // 3. Captions (Burn-in)
      if (options.captionPath) {
        // ass filter is generally better for complex styling, subtitles filter for simple srt
         // Ensure path is absolute or relative correctly for ffmpeg
        const absoluteCaptionPath = path.resolve(options.captionPath);
        // command.videoFilters(`subtitles=${absoluteCaptionPath}:force_style='Fontname=Arial,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=1,Shadow=0,MarginV=20'`);
        // Using subtitles filter which supports both ass and srt
        // Escaping can be tricky, so be careful with paths
        // On Windows duplicate backslashes, on Linux/Mac standard paths work
        // Using a simpler approach:
        const filters = [];
        if (options.crop) {
             const { x, y, w, h } = options.crop;
             filters.push(`crop=iw*${w}:ih*${h}:iw*${x}:ih*${y}`);
        }
        filters.push(`subtitles=${absoluteCaptionPath}:force_style='Fontname=Arial,FontSize=24,Alignment=2'`); // Alignment 2 is bottom center
        
        // Clear previous video filters call and apply chain
        command.videoFilters(filters);
      }

      command
        .output(outputPath)
        .on('end', () => {
          this.logger.log(`Processing finished: ${outputPath}`);
          resolve();
        })
        .on('error', (err) => {
          this.logger.error(`Error processing video: ${err.message}`);
          reject(err);
        })
        .run();
    });
  }
}
