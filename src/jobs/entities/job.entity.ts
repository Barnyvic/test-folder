import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { VideoEntity } from '../../videos/entities/video.entity';
import { TransactionEntity } from '../../transactions/entities/transaction.entity';
import { JobStatusEnum } from '../enums/job-status.enum';

@Entity('jobs')
export class JobEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: JobStatusEnum,
    default: JobStatusEnum.QUEUED,
  })
  status: JobStatusEnum;

  @Column({ nullable: true })
  thumbnailPath?: string;

  @Column({ nullable: true })
  errorMessage?: string;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @ManyToOne(() => UserEntity, (user) => user.jobs)
  @JoinColumn({ name: 'userId' })
  user: UserEntity;

  @Column()
  userId: string;

  @ManyToOne(() => VideoEntity, (video) => video.jobs)
  @JoinColumn({ name: 'videoId' })
  video: VideoEntity;

  @Column()
  videoId: string;

  @OneToMany(() => TransactionEntity, (transaction) => transaction.job)
  transactions: TransactionEntity[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
