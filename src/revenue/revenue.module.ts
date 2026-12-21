import { Module } from '@nestjs/common';
import { RevenueController } from './revenue.controller.js';
import { RevenueService } from './revenue.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  controllers: [RevenueController],
  providers: [RevenueService],
  imports: [DatabaseModule, GardensModule],
})
export class RevenueModule {}
