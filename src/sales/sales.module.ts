import { Module } from '@nestjs/common';
import { SalesController } from './sales.controller.js';
import { SalesService } from './sales.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  controllers: [SalesController],
  providers: [SalesService],
  imports: [DatabaseModule, GardensModule],
  exports: [SalesService],
})
export class SalesModule {}
