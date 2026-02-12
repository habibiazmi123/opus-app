import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { StorageModule } from './storage/storage.module';
import { ProjectsModule } from './projects/projects.module';
import { ClipsModule } from './clips/clips.module';
import { QueueModule } from './queue/queue.module';
import { EventsModule } from './events/events.module';
import { WorkerModule } from './queue/worker.module';
import { WinstonLogger } from './logger/logger.service';
import { VideoModule } from './video/video.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        connection: {
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
        },
      }),
      inject: [ConfigService],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    StorageModule,
    ProjectsModule,
    ClipsModule,
    QueueModule,
    WorkerModule,
    EventsModule,
    VideoModule,
  ],
  controllers: [AppController],
  providers: [AppService, WinstonLogger],
  exports: [WinstonLogger]
})
export class AppModule {}
