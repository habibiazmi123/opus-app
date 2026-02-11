import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Clip, UpdateClipDto } from '@viralclip/shared';

@Injectable()
export class ClipsService {
  constructor(private prisma: PrismaService) {}

  async findByProject(projectId: string): Promise<Clip[]> {
    const clips = await this.prisma.clip.findMany({
      where: { projectId },
      orderBy: { startTime: 'asc' },
    });
    return clips as unknown as Clip[];
  }

  async findOne(id: string): Promise<Clip> {
    const clip = await this.prisma.clip.findUnique({
      where: { id },
    });

    if (!clip) {
      throw new NotFoundException('Clip not found');
    }

    return clip as unknown as Clip;
  }

  async update(id: string, data: UpdateClipDto): Promise<Clip> {
    const clip = await this.prisma.clip.update({
      where: { id },
      data: {
        ...data,
      },
    });
    return clip as unknown as Clip;
  }

  async remove(id: string): Promise<void> {
    await this.prisma.clip.delete({
      where: { id },
    });
  }

  async getDownloadUrl(id: string): Promise<string> {
    const clip = await this.findOne(id);
    // In a real scenario, this might return a presigned URL from S3
    // For now, return the direct URL if public, or generate one
    return clip.videoUrl;
  }
}
