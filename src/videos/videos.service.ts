import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { VideoEntity } from './entities/video.entity';
import { JobEntity } from '../jobs/entities/job.entity';
import { UserEntity } from '../users/entities/user.entity';
import { RabbitMQConfig } from '../common/config/rabbitmq.config';
import { RedisConfigService } from '../common/config/redis.config';
import { CreateVideoDto } from './dto/create-video.dto';
import {
  VideoJobResponseDto,
  JobStatusResponseDto,
} from './dto/video-response.dto';
import { JobStatusEnum } from '../jobs/enums/job-status.enum';
import { VideoProcessingStatusEnum } from './enums/video-processing.enum';

@Injectable()
export class VideosService {
  constructor(
    @InjectRepository(VideoEntity)
    private readonly videoRepository: Repository<VideoEntity>,
    @InjectRepository(JobEntity)
    private readonly jobRepository: Repository<JobEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectQueue('video-processing')
    private readonly videoProcessingQueue: Queue,
    private readonly rabbitMQConfig: RabbitMQConfig,
    private readonly redisConfig: RedisConfigService,
  ) {}

  async createVideoJob(
    createVideoDto: CreateVideoDto,
  ): Promise<VideoJobResponseDto> {
    const user = await this.userRepository.findOne({
      where: { id: createVideoDto.userId },
    });
    if (!user) {
      throw new Error('User not found');
    }

    const video = this.videoRepository.create({
      title: createVideoDto.title,
      description: createVideoDto.description,
      videoUrl: createVideoDto.videoUrl,
      userId: createVideoDto.userId,
      originalFilePath: createVideoDto.videoUrl,
      videoProcessingStatus: VideoProcessingStatusEnum.Pending,
    });
    const savedVideo = await this.videoRepository.save(video);

    const job = this.jobRepository.create({
      status: JobStatusEnum.QUEUED,
      userId: createVideoDto.userId,
      videoId: savedVideo.id,
    });
    const savedJob = await this.jobRepository.save(job);

    await this.videoProcessingQueue.add('process-video', {
      jobId: savedJob.id,
      videoId: savedVideo.id,
      videoUrl: createVideoDto.videoUrl,
    });

    await this.redisConfig.set(
      `job:${savedJob.id}:status`,
      JSON.stringify({
        jobId: savedJob.id,
        status: savedJob.status,
        videoId: savedJob.videoId,
      }),
    );

    return {
      jobId: savedJob.id,
      status: savedJob.status,
      videoId: savedJob.videoId,
      createdAt: savedJob.createdAt,
    };
  }

  async getJobStatus(jobId: string): Promise<JobStatusResponseDto | null> {
    const cachedStatus = await this.redisConfig.get(`job:${jobId}:status`);
    if (cachedStatus) {
      const parsed = JSON.parse(cachedStatus);
      if (
        parsed.status === JobStatusEnum.QUEUED ||
        parsed.status === JobStatusEnum.PROCESSING
      ) {
        const dbJob = await this.jobRepository.findOne({
          where: { id: jobId },
        });
        if (dbJob && dbJob.status !== parsed.status) {
          await this.updateJobStatusCache(dbJob);
          return this.mapJobToResponse(dbJob);
        }
      }
      return parsed;
    }

    const job = await this.jobRepository.findOne({
      where: { id: jobId },
    });

    if (!job) {
      return null;
    }

    await this.updateJobStatusCache(job);
    return this.mapJobToResponse(job);
  }

  private async updateJobStatusCache(job: JobEntity): Promise<void> {
    await this.redisConfig.set(
      `job:${job.id}:status`,
      JSON.stringify(this.mapJobToResponse(job)),
    );
  }

  private mapJobToResponse(job: JobEntity): JobStatusResponseDto {
    return {
      jobId: job.id,
      status: job.status,
      videoId: job.videoId,
      thumbnailPath: job.thumbnailPath,
      errorMessage: job.errorMessage,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    };
  }
}
