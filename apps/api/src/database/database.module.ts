import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { configs } from '@configs';
import { buildDatabaseOptions } from './database.options.js';

@Module({
  imports: [TypeOrmModule.forRoot(buildDatabaseOptions(configs.DATABASE_URL))],
})
export class DatabaseModule {}
