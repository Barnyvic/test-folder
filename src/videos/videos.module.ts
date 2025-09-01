import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { RabbitMqModule } from 'src/common/config/rabbirmq.module';
import { RedisModule } from 'src/common/config/redis.module';
import { VideoEntity } from './entities/video.entity';
import { JobEntity } from '../jobs/entities/job.entity';
import { UserEntity } from '../users/entities/user.entity';
import { VideosController } from './videos.controller';
import { VideosService } from './videos.service';
import { BullConfig } from '../common/config/bull.config';

@Module({
  imports: [
    TypeOrmModule.forFeature([VideoEntity, JobEntity, UserEntity]),
    BullModule.forRootAsync({
      useClass: BullConfig,
    }),
    BullModule.registerQueue({
      name: 'video-processing',
    }),
    RabbitMqModule,
    RedisModule,
  ],
  controllers: [VideosController],
  providers: [VideosService],
  exports: [VideosService],
})
export class VideosModule {}
