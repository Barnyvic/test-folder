import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisConfigService } from './config/redis.config';
import { RabbitMQConfig } from './config/rabbitmq.config';
import { BullConfig } from './config/bull.config';
import { DatabaseConfig } from './config/database.config';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [RedisConfigService, RabbitMQConfig, BullConfig, DatabaseConfig],
  exports: [RedisConfigService, RabbitMQConfig, BullConfig, DatabaseConfig],
})
export class CommonModule {}
