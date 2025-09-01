import { TransactionStatusEnum } from '../enums/transaction-status.enum';

export class TransactionResponseDto {
  transactionId: string;
  status: TransactionStatusEnum;
  jobId: string;
  buyerId: string;
  price: number;
  buyerInfo?: string;
  createdAt: Date;
}

export class TransactionStatusResponseDto {
  transactionId: string;
  status: TransactionStatusEnum;
  jobId: string;
  buyerId: string;
  price: number;
  buyerInfo?: string;
  errorMessage?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
