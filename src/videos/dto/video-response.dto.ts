import { JobStatusEnum } from '../../jobs/enums/job-status.enum';

export class VideoJobResponseDto {
  jobId: string;
  status: JobStatusEnum;
  videoId: string;
  createdAt: Date;
}

export class JobStatusResponseDto {
  jobId: string;
  status: JobStatusEnum;
  videoId: string;
  thumbnailPath?: string;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
