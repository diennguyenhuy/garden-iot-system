import { Module } from '@nestjs/common';
import { EnvironmentControlService } from './environment-control.service.js';
import { EnvironmentControlController } from './environment-control.controller.js';
import { DevicesModule } from '../devices/devices.module.js';
import { MqttModule } from '../mqtt/mqtt.module.js';

@Module({
  providers: [EnvironmentControlService],
  controllers: [EnvironmentControlController],
  imports: [DevicesModule, MqttModule],
})
export class EnvironmentControlModule {}
