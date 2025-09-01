import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { RabbitMQConfig } from '../common/config/rabbitmq.config';
import { TransactionsService } from '../transactions/transactions.service';
import { TransactionStatusEnum } from '../transactions/enums/transaction-status.enum';
import { RabbitMqQueueEnums } from '../common/config/enum/rabbitMq-enums';
import { TransactionProcessingMessage } from './interface/transactionProcesssing.interface';


@Injectable()
export class TransactionProcessingService implements OnModuleInit {
  private readonly logger = new Logger(TransactionProcessingService.name);

  constructor(
    private readonly rabbitMQConfig: RabbitMQConfig,
    private readonly transactionsService: TransactionsService,
  ) {}

  async onModuleInit() {
    await this.rabbitMQConfig.connect();
    await this.startConsumingTransactions();
  }

  private async startConsumingTransactions(): Promise<void> {
    this.logger.log('Starting to consume transaction processing messages...');
    await this.rabbitMQConfig.subscribeToQueue(
      RabbitMqQueueEnums.TRANSACTION_PROCESSING,
      this.processTransaction.bind(this),
    );
  }

  private async processTransaction(
    message: TransactionProcessingMessage,
  ): Promise<void> {
    const { transactionId, jobId, buyerId, price, buyerInfo } = message;
    this.logger.log(`Processing transaction ${transactionId} for job ${jobId}`);

    try {
      const processingTime = Math.random() * 2000 + 1000;
      await new Promise((resolve) => setTimeout(resolve, processingTime));

      const isSuccessful = this.simulateTransactionProcessing(price, buyerInfo);

      if (isSuccessful) {
        await this.transactionsService.updateTransactionStatus(
          transactionId,
          TransactionStatusEnum.SOLD,
        );
        this.logger.log(
          `Transaction ${transactionId} processed successfully - SOLD`,
        );
      } else {
        await this.transactionsService.updateTransactionStatus(
          transactionId,
          TransactionStatusEnum.FAILED,
          'Transaction processing failed due to payment issues',
        );
        this.logger.log(
          `Transaction ${transactionId} failed during processing`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Error processing transaction ${transactionId}:`,
        error,
      );

      await this.transactionsService.updateTransactionStatus(
        transactionId,
        TransactionStatusEnum.FAILED,
        error.message || 'Unexpected error during transaction processing',
      );
    }
  }

  private simulateTransactionProcessing(
    price: number,
    buyerInfo?: string,
  ): boolean {
    if (price > 1000) {
      return Math.random() > 0.3;
    }

    if (buyerInfo && buyerInfo.trim().length > 0) {
      return Math.random() > 0.1;
    }

    return Math.random() > 0.2;
  }

  async processTransactionManually(transactionId: string): Promise<void> {
    this.logger.log(`Manually processing transaction ${transactionId}`);
    const message: TransactionProcessingMessage = {
      transactionId,
      jobId: 'manual',
      buyerId: 'manual',
      price: 0,
    };

    await this.processTransaction(message);
  }
}
