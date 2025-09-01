export interface TransactionProcessingMessage {
  transactionId: string;
  jobId: string;
  buyerId: string;
  price: number;
  buyerInfo?: string;
}
