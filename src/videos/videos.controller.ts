import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { VideosService } from './videos.service';
import { CreateVideoDto } from './dto/create-video.dto';
import {
  VideoJobResponseDto,
  JobStatusResponseDto,
} from './dto/video-response.dto';

@Controller('videos')
export class VideosController {
  constructor(private readonly videosService: VideosService) {}

  @Post()
  async createVideo(
    @Body() createVideoDto: CreateVideoDto,
  ): Promise<VideoJobResponseDto> {
    try {
      return await this.videosService.createVideoJob(createVideoDto);
    } catch (error) {
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to create video job',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':jobId/status')
  async getJobStatus(
    @Param('jobId') jobId: string,
  ): Promise<JobStatusResponseDto> {
    try {
      const jobStatus = await this.videosService.getJobStatus(jobId);
      if (!jobStatus) {
        throw new HttpException('Job not found', HttpStatus.NOT_FOUND);
      }
      return jobStatus;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        error instanceof Error ? error.message : 'Failed to get job status',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
