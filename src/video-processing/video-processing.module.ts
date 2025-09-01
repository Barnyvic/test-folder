import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { JobEntity } from '../jobs/entities/job.entity';
import { VideoEntity } from '../videos/entities/video.entity';
import { RedisModule } from '../common/config/redis.module';
import { VideoProcessingProcessor } from './video-processing.processor';
import { BullConfig } from '../common/config/bull.config';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobEntity, VideoEntity]),
    BullModule.forRootAsync({
      useClass: BullConfig,
    }),
    BullModule.registerQueue({
      name: 'video-processing',
    }),
    RedisModule,
  ],
  providers: [VideoProcessingProcessor],
  exports: [VideoProcessingProcessor],
})
export class VideoProcessingModule {}
