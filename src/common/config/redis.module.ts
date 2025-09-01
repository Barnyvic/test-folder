import { Module } from '@nestjs/common';
import { RedisConfigService } from './redis.config';

@Module({
  imports: [],
  controllers: [],
  providers: [RedisConfigService],
  exports: [RedisConfigService],
})
export class RedisModule {}
