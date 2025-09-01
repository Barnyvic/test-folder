import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { UserEntity } from '../../users/entities/user.entity';
import { JobEntity } from '../../jobs/entities/job.entity';
import { TransactionStatusEnum } from '../enums/transaction-status.enum';

@Entity('transactions')
@Index(['jobId', 'buyerId'], { unique: true })
export class TransactionEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: TransactionStatusEnum,
    default: TransactionStatusEnum.PENDING,
  })
  status: TransactionStatusEnum;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column({ nullable: true })
  buyerInfo?: string;

  @Column({ nullable: true })
  errorMessage?: string;

  @Column({ type: 'timestamp', nullable: true })
  processedAt?: Date;

  @ManyToOne(() => UserEntity, (user) => user.transactions)
  @JoinColumn({ name: 'buyerId' })
  buyer: UserEntity;

  @Column()
  buyerId: string;

  @ManyToOne(() => JobEntity, (job) => job.transactions)
  @JoinColumn({ name: 'jobId' })
  job: JobEntity;

  @Column()
  jobId: string;

  @Column({ nullable: true, unique: true })
  idempotencyKey?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
