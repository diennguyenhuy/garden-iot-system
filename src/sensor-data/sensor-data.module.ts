import { Module } from '@nestjs/common';
import { SensorDataController } from './sensor-data.controller.js';
import { SensorDataService } from './sensor-data.service.js';
import { DatabaseModule } from '../infrastructure/database/database.module.js';
import { DevicesModule } from '../devices/devices.module.js';
import { GardensModule } from '../gardens/gardens.module.js';

@Module({
  controllers: [SensorDataController],
  providers: [SensorDataService],
  imports: [DatabaseModule, DevicesModule, GardensModule],
  exports: [SensorDataService],
})
export class SensorDataModule {}
