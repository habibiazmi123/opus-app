import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth(): { status: string; message: string; timestamp: string } {
    return {
      status: 'ok',
      message: 'ViralClip AI API is running',
      timestamp: new Date().toISOString(),
    };
  }
}
