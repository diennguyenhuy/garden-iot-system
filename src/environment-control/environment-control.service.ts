import { Injectable } from '@nestjs/common';
import { DevicesService } from '../devices/devices.service.js';
import { MqttService } from '../mqtt/mqtt.service.js';
import { ControlLedsInput } from './environment-control.schemas.js';
import { SafeUser } from '../users/users.types.js';

@Injectable()
export class EnvironmentControlService {
    constructor(
        private readonly devicesService: DevicesService,
        private readonly mqttService: MqttService
    ) {}

    async controlLeds(deviceId: string, input: ControlLedsInput, currentUser: SafeUser) {
        const device = await this.devicesService.assertDeviceAccess(deviceId, currentUser);
        const commandPayload = {
            gardenId: device.gardenId,
            deviceId: device.id,
            deviceIdentifier: device.deviceIdentifier,
            userId: currentUser.id,
            leds: input,
            issuedAt: new Date().toISOString(),
        };

        const topic = await this.mqttService.publishCommand(
            device.deviceIdentifier,
            commandPayload,
        );

        return {
            status: 'command_published',
            topic,
            command: commandPayload,
        };
    }
}
