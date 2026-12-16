import { Module } from '@nestjs/common';
import { VegetablesController } from './vegetables.controller.js';
import { VegetablesService } from './vegetables.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  controllers: [VegetablesController],
  providers: [VegetablesService],
  imports: [DatabaseModule, GardensModule],
  exports: [VegetablesService],
})
export class VegetablesModule {}
