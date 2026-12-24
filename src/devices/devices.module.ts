import { Module } from '@nestjs/common';
import { DevicesController } from './devices.controller.js';
import { DevicesService } from './devices.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  controllers: [DevicesController],
  providers: [DevicesService],
  imports: [DatabaseModule, GardensModule],
  exports: [DevicesService],
})
export class DevicesModule {}
