import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { VideoProducer } from '../queue/video.producer';
import { 
  CreateProjectDto, 
  UpdateProjectDto, 
  Project, 
  ProcessingStatus, 
  SourceType 
} from '@viralclip/shared';

@Injectable()
export class ProjectsService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
    private videoProducer: VideoProducer,
  ) {}

  async create(userId: string, data: CreateProjectDto): Promise<Project> {
    const project = await this.prisma.project.create({
      data: {
        userId,
        title: data.title,
        sourceType: data.sourceType,
        sourceUrl: data.sourceUrl,
        videoUrl: '', // Will be updated after upload or download
        status: data.sourceType === SourceType.YOUTUBE ? ProcessingStatus.QUEUED : ProcessingStatus.QUEUED, 
        duration: 0, 
      },
      include: {
        user: {
          select: { id: true, name: true, email: true }
        }
      }
    });

    if (data.sourceType === SourceType.YOUTUBE && data.sourceUrl) {
        await this.videoProducer.addProcessingJob(project.id, data.sourceUrl);
    }

    return project as unknown as Project;
  }

  async findAll(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.prisma.project.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { clips: true }
      }),
      this.prisma.project.count({ where: { userId } }),
    ]);

    return {
      items: items as unknown as Project[],
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(userId: string, id: string): Promise<Project> {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: { clips: true },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (project.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return project as unknown as Project;
  }

  async update(userId: string, id: string, data: UpdateProjectDto): Promise<Project> {
    await this.findOne(userId, id); // check existence and permission

    return this.prisma.project.update({
      where: { id },
      data: {
        ...data,
      },
    }) as unknown as Project;
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOne(userId, id); // check existence and permission
    await this.prisma.project.delete({ where: { id } });
  }

  async uploadVideo(userId: string, id: string, file: Express.Multer.File): Promise<Project> {
    const project = await this.findOne(userId, id);

    if (project.sourceType !== SourceType.UPLOAD) {
      throw new BadRequestException('Project is not of type UPLOAD');
    }

    const videoUrl = await this.storage.uploadVideo(file);

    await this.videoProducer.addProcessingJob(id, videoUrl);

    return this.prisma.project.update({
      where: { id },
      data: {
        videoUrl,
        status: ProcessingStatus.QUEUED, // Ready for processing
      },
    }) as unknown as Project;
  }

  async updateStatus(id: string, status: ProcessingStatus, progress: number): Promise<Project> {
    return this.prisma.project.update({
      where: { id },
      data: {
        status,
        progress,
      },
    }) as unknown as Project;
  }
}
