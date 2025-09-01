import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionEntity } from '../transactions/entities/transaction.entity';
import { JobEntity } from '../jobs/entities/job.entity';
import { UserEntity } from '../users/entities/user.entity';
import { RabbitMqModule } from '../common/config/rabbirmq.module';
import { RedisModule } from '../common/config/redis.module';
import { TransactionProcessingService } from './transaction-processing.service';
import { TransactionsService } from '../transactions/transactions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransactionEntity, JobEntity, UserEntity]),
    RabbitMqModule,
    RedisModule,
  ],
  providers: [TransactionProcessingService, TransactionsService],
  exports: [TransactionProcessingService],
})
export class TransactionProcessingModule {}
