import { Injectable } from '@nestjs/common';
import * as fs from 'fs';

interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker?: string;
}

@Injectable()
export class CaptionGenerator {
  generateSRT(segments: TranscriptSegment[], outputPath: string): void {
    const srtContent = segments
      .map((seg, index) => {
        const start = this.formatTimeSRT(seg.start);
        const end = this.formatTimeSRT(seg.end);
        return `${index + 1}\n${start} --> ${end}\n${seg.text.trim()}\n`;
      })
      .join('\n');

    fs.writeFileSync(outputPath, srtContent);
  }

  generateASS(segments: TranscriptSegment[], outputPath: string): void {
    // Basic ASS header
    const header = `[Script Info]
ScriptType: v4.00+
PlayResX: 384
PlayResY: 288

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,1,0,2,10,10,10,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

    const events = segments
      .map((seg) => {
        const start = this.formatTimeASS(seg.start);
        const end = this.formatTimeASS(seg.end);
        // Simple style application
        return `Dialogue: 0,${start},${end},Default,,0,0,0,,${seg.text.trim()}`;
      })
      .join('\n');

    fs.writeFileSync(outputPath, header + events);
  }

  private formatTimeSRT(seconds: number): string {
    const date = new Date(0);
    date.setMilliseconds(seconds * 1000);
    const iso = date.toISOString();
    // 1970-01-01T00:00:00.000Z -> 00:00:00,000
    return iso.substr(11, 8) + ',' + iso.substr(20, 3);
  }

  private formatTimeASS(seconds: number): string {
    const date = new Date(0);
    date.setMilliseconds(seconds * 1000);
    // 0:00:00.00
    const h = date.getUTCHours();
    const m = date.getUTCMinutes();
    const s = date.getUTCSeconds();
    const ms = Math.floor(date.getUTCMilliseconds() / 10); // 2 digits
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  }
}
