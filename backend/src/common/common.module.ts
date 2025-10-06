import { Module } from '@nestjs/common';
import { LoggerModule } from './logger/logger.module';
import { DatabaseModule } from './database/database.module';
import { CacheModule } from './cache/cache.module';

@Module({
  imports: [LoggerModule, DatabaseModule, CacheModule],
  exports: [LoggerModule, DatabaseModule, CacheModule],
})
export class CommonModule {}