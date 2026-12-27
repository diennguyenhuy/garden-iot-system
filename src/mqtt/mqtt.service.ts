import { Injectable, Logger, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import mqtt, { type MqttClient } from 'mqtt';
import { EnvConfig } from '../common/config/env.validation.js';
import { SensorDataService } from '../sensor-data/sensor-data.service.js';
import { telemetryPayloadSchema } from '../sensor-data/sensor-data.schemas.js';

@Injectable()
export class MqttService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(MqttService.name);
    private client: MqttClient | null = null;
    private readonly topicPrefix: string;

    constructor(
        private readonly configService: ConfigService<EnvConfig, true>,
        private readonly sensorDataService: SensorDataService,
    ) {
        this.topicPrefix = configService.get('MQTT_TOPIC_PREFIX', { infer: true });
    }

    onModuleInit() {
        const enabled = this.configService.get('MQTT_ENABLED', { infer: true });
        if (!enabled) {
            this.logger.log('MQTT client is disabled via MQTT_ENABLED=false');
            return;
        }

        const brokerUrl = this.configService.get('MQTT_BROKER_URL', { infer: true });
        const telemetryTopic = `${this.topicPrefix}/devices/+/telemetry`;

        this.client = mqtt.connect(brokerUrl, {
            clientId: `garden-backend-${Math.random().toString(16).slice(2, 10)}`,
            clean: true,
            reconnectPeriod: 5000,
        });

        this.client.on('connect', () => {
            this.logger.log(`Connected to MQTT broker: ${brokerUrl}`);
            this.client?.subscribe(telemetryTopic, { qos: 1 }, (e) => {
                if (e) {
                    this.logger.error(`Failed to subscribe to ${telemetryTopic}: ${e.message}`);
                } else {
                    this.logger.log(`Subscribed to MQTT topic: ${telemetryTopic}`);
                }
            });
        }).on('message', (topic, messageBuffer) => {
            void this.handleMessage(topic, messageBuffer);
        }).on('error', e => {
            this.logger.error(`MQTT Error: ${e.message}`);
        });
    }
    
    async onModuleDestroy() {
        if (this.client) {
            await this.client.endAsync();
            this.logger.log('Disconnected from MQTT broker');
        }
    }

    async publishCommand(deviceIdentifier: string, payload: Record<string, unknown>): Promise<string> {
        if (!this.client || !this.client.connected) {
            throw new ServiceUnavailableException('MQTT Broker is not connected');
        }

        const topic = `${this.topicPrefix}/devices/${deviceIdentifier}/commands`;
        await this.client.publishAsync(topic, JSON.stringify(payload), { qos: 1 });
        this.logger.log(`Published command to ${topic}`);
        return topic;
    }

    private async handleMessage(topic: string, messageBuffer: Buffer) {
        const deviceIdentifier = this.extractDeviceIdentifier(topic);
        if (!deviceIdentifier) {
            return;
        }

        let rawJson: unknown;
        try {
            rawJson = JSON.parse(messageBuffer.toString('utf-8'));
        } catch  {
            this.logger.warn(`Invalid JSON payload on topic "${topic}"`);
            return;
        }

        const parsed = telemetryPayloadSchema.safeParse(rawJson);
        if (!parsed.success) {
            this.logger.warn(`Invalid telemetry payload from "${deviceIdentifier}": ${parsed.error.issues.map(i => i.message).join(', ')}`);
            return;
        }

        try {
            const saved = await this.sensorDataService.ingestTelemetry(deviceIdentifier, parsed.data);
            if (saved) {
                this.logger.log(`Saved telemetry from "${deviceIdentifier}": temp=${parsed.data.temperature}, hum=${parsed.data.humidity}`);
            }
        } catch (e) {
            this.logger.error(`Failed to save telemetry from "${deviceIdentifier}"`, e instanceof Error ? e.stack : String(e));
        }
    }

    private extractDeviceIdentifier(topic: string): string | null {
        const prefix = `${this.topicPrefix}/devices/`;
        const suffix = '/telemetry';

        if (!topic.startsWith(prefix) || !topic.endsWith(suffix)) {
            return null;
        }

        const id =  topic.slice(prefix.length, -suffix.length);
        return id && !id.includes('/') ? id : null;
    }
}
