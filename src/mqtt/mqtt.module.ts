import { Module } from '@nestjs/common';
import { MqttService } from './mqtt.service.js';
import { SensorDataModule } from '../sensor-data/sensor-data.module.js';

@Module({
  providers: [MqttService],
  imports: [SensorDataModule],
  exports: [MqttService],
})
export class MqttModule {}
