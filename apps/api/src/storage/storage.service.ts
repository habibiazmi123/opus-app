import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';

@Injectable()
export class StorageService implements OnModuleInit {
  private minioClient: Minio.Client;
  private bucketVideos: string;
  private bucketClips: string;
  private bucketThumbnails: string;

  constructor(private configService: ConfigService) {
    this.bucketVideos = this.configService.get('MINIO_BUCKET_VIDEOS', 'videos');
    this.bucketClips = this.configService.get('MINIO_BUCKET_CLIPS', 'clips');
    this.bucketThumbnails = this.configService.get('MINIO_BUCKET_THUMBNAILS', 'thumbnails');

    this.minioClient = new Minio.Client({
      endPoint: this.configService.get('MINIO_ENDPOINT', 'localhost'),
      port: parseInt(this.configService.get('MINIO_PORT', '9000')),
      useSSL: this.configService.get('MINIO_USE_SSL') === 'true',
      accessKey: this.configService.get('MINIO_ACCESS_KEY', 'minioadmin'),
      secretKey: this.configService.get('MINIO_SECRET_KEY', 'minioadmin'),
    });
  }

  async onModuleInit() {
    await this.ensureBucket(this.bucketVideos);
    await this.ensureBucket(this.bucketClips);
    await this.ensureBucket(this.bucketThumbnails);
  }

  private async ensureBucket(bucketName: string) {
    const exists = await this.minioClient.bucketExists(bucketName);
    if (!exists) {
      await this.minioClient.makeBucket(bucketName, 'us-east-1');
      // Set public policy for downloads if needed, or presigned urls
      // For now, we assume public read for simplicity in dev
      const policy = {
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: { AWS: ['*'] },
            Action: ['s3:GetObject'],
            Resource: [`arn:aws:s3:::${bucketName}/*`],
          },
        ],
      };
      await this.minioClient.setBucketPolicy(bucketName, JSON.stringify(policy));
    }
  }

  async uploadVideo(file: Express.Multer.File): Promise<string> {
    const filename = `${Date.now()}-${file.originalname}`;
    await this.minioClient.putObject(
      this.bucketVideos,
      filename,
      file.buffer,
      file.size,
      { 'Content-Type': file.mimetype }
    );
    return this.getFileUrl(this.bucketVideos, filename);
  }

  async uploadFile(bucket: string, filename: string, buffer: Buffer, mimetype: string): Promise<string> {
      await this.minioClient.putObject(bucket, filename, buffer, buffer.length, { 'Content-Type': mimetype });
      return this.getFileUrl(bucket, filename);
  }

  private getFileUrl(bucket: string, filename: string): string {
    const host = this.configService.get('MINIO_ENDPOINT', 'localhost');
    const port = this.configService.get('MINIO_PORT', '9000');
    const protocol = this.configService.get('MINIO_USE_SSL') === 'true' ? 'https' : 'http';
    return `${protocol}://${host}:${port}/${bucket}/${filename}`;
  }
}
