import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransactionEntity } from './entities/transaction.entity';
import { JobEntity } from '../jobs/entities/job.entity';
import { UserEntity } from '../users/entities/user.entity';
import { RabbitMqModule } from '../common/config/rabbirmq.module';
import { RedisModule } from '../common/config/redis.module';
import { TransactionsController } from './transactions.controller';
import { TransactionsService } from './transactions.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([TransactionEntity, JobEntity, UserEntity]),
    RabbitMqModule,
    RedisModule,
  ],
  controllers: [TransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
