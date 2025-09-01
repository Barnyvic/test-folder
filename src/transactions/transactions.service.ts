import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransactionEntity } from './entities/transaction.entity';
import { JobEntity } from '../jobs/entities/job.entity';
import { UserEntity } from '../users/entities/user.entity';
import { RabbitMQConfig } from '../common/config/rabbitmq.config';
import { RedisConfigService } from '../common/config/redis.config';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import {
  TransactionResponseDto,
  TransactionStatusResponseDto,
} from './dto/transaction-response.dto';
import { TransactionStatusEnum } from './enums/transaction-status.enum';
import { JobStatusEnum } from '../jobs/enums/job-status.enum';
import { RabbitMqQueueEnums } from '../common/config/enum/rabbitMq-enums';

interface DatabaseError extends Error {
  code?: string;
}

@Injectable()
export class TransactionsService {
  constructor(
    @InjectRepository(TransactionEntity)
    private readonly transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(JobEntity)
    private readonly jobRepository: Repository<JobEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly rabbitMQConfig: RabbitMQConfig,
    private readonly redisConfig: RedisConfigService,
  ) {}

  async createTransaction(
    createTransactionDto: CreateTransactionDto,
  ): Promise<TransactionResponseDto> {
    if (createTransactionDto.idempotencyKey) {
      const existingTransaction = await this.transactionRepository.findOne({
        where: { idempotencyKey: createTransactionDto.idempotencyKey },
      });
      if (existingTransaction) {
        return this.mapTransactionToResponse(existingTransaction);
      }
    }

    const existingTransactionByJobBuyer =
      await this.transactionRepository.findOne({
        where: {
          jobId: createTransactionDto.jobId,
          buyerId: createTransactionDto.buyerId,
        },
      });

    if (existingTransactionByJobBuyer) {
      return this.mapTransactionToResponse(existingTransactionByJobBuyer);
    }

    const job = await this.jobRepository.findOne({
      where: { id: createTransactionDto.jobId },
    });
    if (!job) {
      throw new BadRequestException('Job not found');
    }
    if (job.status !== JobStatusEnum.COMPLETED) {
      throw new BadRequestException(
        'Job must be completed before creating a transaction',
      );
    }

    const buyer = await this.userRepository.findOne({
      where: { id: createTransactionDto.buyerId },
    });
    if (!buyer) {
      throw new BadRequestException('Buyer not found');
    }

    const transaction = this.transactionRepository.create({
      jobId: createTransactionDto.jobId,
      buyerId: createTransactionDto.buyerId,
      price: createTransactionDto.price,
      buyerInfo: createTransactionDto.buyerInfo,
      status: TransactionStatusEnum.PENDING,
      idempotencyKey: createTransactionDto.idempotencyKey,
    });

    let savedTransaction: TransactionEntity;
    try {
      savedTransaction = await this.transactionRepository.save(transaction);
    } catch (error) {
      const dbError = error as DatabaseError;
      if (dbError.code === '23505') {
        const existingTransaction = await this.transactionRepository.findOne({
          where: {
            jobId: createTransactionDto.jobId,
            buyerId: createTransactionDto.buyerId,
          },
        });
        if (existingTransaction) {
          return this.mapTransactionToResponse(existingTransaction);
        }
      }
      throw error;
    }

    await this.rabbitMQConfig.publishToQueue(
      RabbitMqQueueEnums.TRANSACTION_PROCESSING,
      {
        transactionId: savedTransaction.id,
        jobId: savedTransaction.jobId,
        buyerId: savedTransaction.buyerId,
        price: savedTransaction.price,
        buyerInfo: savedTransaction.buyerInfo,
      },
    );

    await this.redisConfig.set(
      `transaction:${savedTransaction.id}:status`,
      JSON.stringify({
        transactionId: savedTransaction.id,
        status: savedTransaction.status,
        jobId: savedTransaction.jobId,
        buyerId: savedTransaction.buyerId,
        price: savedTransaction.price,
      }),
    );

    return {
      transactionId: savedTransaction.id,
      status: savedTransaction.status,
      jobId: savedTransaction.jobId,
      buyerId: savedTransaction.buyerId,
      price: savedTransaction.price,
      buyerInfo: savedTransaction.buyerInfo,
      createdAt: savedTransaction.createdAt,
    };
  }

  async getTransactionStatus(
    transactionId: string,
  ): Promise<TransactionStatusResponseDto | null> {
    const cachedStatus = await this.redisConfig.get(
      `transaction:${transactionId}:status`,
    );
    if (cachedStatus) {
      const parsed = JSON.parse(cachedStatus) as TransactionStatusResponseDto;
      if (parsed.status === TransactionStatusEnum.PENDING) {
        const dbTransaction = await this.transactionRepository.findOne({
          where: { id: transactionId },
        });
        if (dbTransaction && dbTransaction.status !== parsed.status) {
          await this.updateTransactionStatusCache(dbTransaction);
          return this.mapTransactionToResponse(dbTransaction);
        }
      }
      return parsed;
    }

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!transaction) {
      return null;
    }

    await this.updateTransactionStatusCache(transaction);
    return this.mapTransactionToResponse(transaction);
  }

  async updateTransactionStatus(
    transactionId: string,
    status: TransactionStatusEnum,
    errorMessage?: string,
  ): Promise<void> {
    const currentTransaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });

    if (!currentTransaction) {
      throw new BadRequestException('Transaction not found');
    }

    if (this.isStatusDowngrade(currentTransaction.status, status)) {
      throw new BadRequestException(
        `Cannot update status from ${currentTransaction.status} to ${status}`,
      );
    }

    if (currentTransaction.status === status) {
      return;
    }

    const updateData: Partial<TransactionEntity> = {
      status,
      processedAt: new Date(),
    };
    if (errorMessage) {
      updateData.errorMessage = errorMessage;
    }

    await this.transactionRepository.update(transactionId, updateData);

    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId },
    });
    if (transaction) {
      await this.updateTransactionStatusCache(transaction);
    }
  }

  private isStatusDowngrade(
    currentStatus: TransactionStatusEnum,
    newStatus: TransactionStatusEnum,
  ): boolean {
    const statusHierarchy = {
      [TransactionStatusEnum.PENDING]: 1,
      [TransactionStatusEnum.SOLD]: 2,
      [TransactionStatusEnum.FAILED]: 3,
    };

    return statusHierarchy[newStatus] < statusHierarchy[currentStatus];
  }

  private async updateTransactionStatusCache(
    transaction: TransactionEntity,
  ): Promise<void> {
    await this.redisConfig.set(
      `transaction:${transaction.id}:status`,
      JSON.stringify(this.mapTransactionToResponse(transaction)),
    );
  }

  private mapTransactionToResponse(
    transaction: TransactionEntity,
  ): TransactionStatusResponseDto {
    return {
      transactionId: transaction.id,
      status: transaction.status,
      jobId: transaction.jobId,
      buyerId: transaction.buyerId,
      price: transaction.price,
      buyerInfo: transaction.buyerInfo,
      errorMessage: transaction.errorMessage,
      processedAt: transaction.processedAt,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
    };
  }
}
