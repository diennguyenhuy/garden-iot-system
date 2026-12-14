import { Module } from '@nestjs/common';
import { GardensController } from './gardens.controller.js';
import { GardensService } from './gardens.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';

@Module({
  imports: [DatabaseModule],
  controllers: [GardensController],
  providers: [GardensService],
  exports: [GardensService],
})
export class GardensModule {}
