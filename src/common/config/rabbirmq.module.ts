import { Module } from '@nestjs/common';
import { RabbitMQConfig } from './rabbitmq.config';

@Module({
  imports: [],
  controllers: [],
  providers: [RabbitMQConfig],
  exports: [RabbitMQConfig],
})
export class RabbitMqModule {}
