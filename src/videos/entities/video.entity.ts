import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { VideoProcessingStatusEnum } from '../enums/video-processing.enum';
import { UserEntity } from '../../users/entities/user.entity';
import { JobEntity } from '../../jobs/entities/job.entity';

@Entity('videos')
@Index(['title', 'description'])
export class VideoEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column()
  description: string;

  @Column()
  videoUrl: string;

  @Column('string', { length: 256, nullable: true })
  thumbnail?: string;

  @Column('string', { length: 256 })
  originalFilePath: string;

  @Column('string')
  videoProcessingStatus: VideoProcessingStatusEnum;

  @ManyToOne(() => UserEntity, (user) => user.videos)
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column()
  userId: string;

  @OneToMany(() => JobEntity, (job) => job.video)
  jobs: JobEntity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
