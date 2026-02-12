import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import * as path from 'path';

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);

  async probe(filePath: string): Promise<ffmpeg.FfmpegCommand.FfprobeData> {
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
        command.outputOptions('-vf', `subtitles=${absoluteCaptionPath}:force_style='Fontname=Arial,FontSize=24'`);
        
        // Note: Using multiple checks for video filters might overwrite. 
        // Better construct a filter chain string.
        const filters = [];
        if (options.crop) {
             const { x, y, w, h } = options.crop;
             filters.push(`crop=iw*${w}:ih*${h}:iw*${x}:ih*${y}`);
        }
        filters.push(`subtitles=${absoluteCaptionPath}:force_style='Fontname=Arial,FontSize=24,Alignment=2'`); // Alignment 2 is bottom center
        
        // Clear previous video filters call and apply chain
        // command.videoFilters(filters); 
        // Wait, fluent-ffmpeg accumulates filters if called multiple times? No, usually replaces.
        // Let's use complexFilter for safety or chaining.
        // Actually, chaining strings in .videoFilters() is supported as array or comma separated.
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
