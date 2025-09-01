import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import {
  TransactionResponseDto,
  TransactionStatusResponseDto,
} from './dto/transaction-response.dto';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  async createTransaction(
    @Body() createTransactionDto: CreateTransactionDto,
  ): Promise<TransactionResponseDto> {
    try {
      return await this.transactionsService.createTransaction(
        createTransactionDto,
      );
    } catch (error) {
      throw new HttpException(
        error.message || 'Failed to create transaction',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':transactionId/status')
  async getTransactionStatus(
    @Param('transactionId') transactionId: string,
  ): Promise<TransactionStatusResponseDto> {
    try {
      const transactionStatus =
        await this.transactionsService.getTransactionStatus(transactionId);
      if (!transactionStatus) {
        throw new HttpException('Transaction not found', HttpStatus.NOT_FOUND);
      }
      return transactionStatus;
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        error.message || 'Failed to get transaction status',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
