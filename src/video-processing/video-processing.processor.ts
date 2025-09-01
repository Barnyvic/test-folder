import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bullmq';
import { JobEntity } from '../jobs/entities/job.entity';
import { VideoEntity } from '../videos/entities/video.entity';
import { JobStatusEnum } from '../jobs/enums/job-status.enum';
import { VideoProcessingStatusEnum } from '../videos/enums/video-processing.enum';
import { RedisConfigService } from '../common/config/redis.config';

interface VideoProcessingJobData {
  jobId: string;
  videoId: string;
  videoUrl: string;
}

@Processor('video-processing')
@Injectable()
export class VideoProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoProcessingProcessor.name);

  constructor(
    @InjectRepository(JobEntity)
    private readonly jobRepository: Repository<JobEntity>,
    @InjectRepository(VideoEntity)
    private readonly videoRepository: Repository<VideoEntity>,
    private readonly redisConfig: RedisConfigService,
  ) {
    super();
  }

  async process(job: Job<VideoProcessingJobData>): Promise<void> {
    const { jobId, videoId, videoUrl } = job.data;
    this.logger.log(`Processing video job ${jobId} for video ${videoId}`);

    try {
      await this.updateJobStatus(jobId, JobStatusEnum.PROCESSING, new Date());

      await this.videoRepository.update(videoId, {
        videoProcessingStatus: VideoProcessingStatusEnum.Processing,
      });

      await this.simulateVideoProcessing(videoUrl);

      const thumbnailPath = `/thumbnails/${videoId}_thumbnail.jpg`;

      await this.updateJobStatus(
        jobId,
        JobStatusEnum.COMPLETED,
        undefined,
        new Date(),
        thumbnailPath,
      );

      await this.videoRepository.update(videoId, {
        videoProcessingStatus: VideoProcessingStatusEnum.Completed,
        thumbnail: thumbnailPath,
      });

      this.logger.log(`Successfully processed video job ${jobId}`);
    } catch (error) {
      this.logger.error(`Failed to process video job ${jobId}:`, error);

      await this.updateJobStatus(
        jobId,
        JobStatusEnum.FAILED,
        undefined,
        new Date(),
        undefined,
        error.message,
      );

      await this.videoRepository.update(videoId, {
        videoProcessingStatus: VideoProcessingStatusEnum.Failed,
      });
    }
  }

  private async simulateVideoProcessing(videoUrl: string): Promise<void> {
    const processingTime = Math.random() * 3000 + 2000;
    await new Promise((resolve) => setTimeout(resolve, processingTime));

    if (Math.random() < 0.1) {
      throw new Error('Simulated video processing failure');
    }

    this.logger.log(`Simulated processing of video: ${videoUrl}`);
  }

  private async updateJobStatus(
    jobId: string,
    status: JobStatusEnum,
    startedAt?: Date,
    completedAt?: Date,
    thumbnailPath?: string,
    errorMessage?: string,
  ): Promise<void> {
    const updateData: Partial<JobEntity> = { status };
    if (startedAt) updateData.startedAt = startedAt;
    if (completedAt) updateData.completedAt = completedAt;
    if (thumbnailPath) updateData.thumbnailPath = thumbnailPath;
    if (errorMessage) updateData.errorMessage = errorMessage;

    await this.jobRepository.update(jobId, updateData);

    const job = await this.jobRepository.findOne({ where: { id: jobId } });
    if (job) {
      await this.redisConfig.set(
        `job:${jobId}:status`,
        JSON.stringify({
          jobId: job.id,
          status: job.status,
          videoId: job.videoId,
          thumbnailPath: job.thumbnailPath,
          errorMessage: job.errorMessage,
          startedAt: job.startedAt,
          completedAt: job.completedAt,
          createdAt: job.createdAt,
          updatedAt: job.updatedAt,
        }),
      );
    }
  }
}
