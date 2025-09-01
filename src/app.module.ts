import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { DatabaseModule } from './common/config/database.module';
import { VideosModule } from './videos/videos.module';
import { UsersModule } from './users/users.module';
import { TransactionsModule } from './transactions/transactions.module';
import { VideoProcessingModule } from './video-processing/video-processing.module';
import { TransactionProcessingModule } from './transaction-processing/transaction-processing.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    CommonModule,
    DatabaseModule,
    VideosModule,
    UsersModule,
    TransactionsModule,
    VideoProcessingModule,
    TransactionProcessingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
