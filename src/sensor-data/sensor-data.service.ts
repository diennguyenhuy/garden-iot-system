import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { DevicesService } from '../devices/devices.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { LatestSensorDataQuery, ListSensorDataQuery, SensorDataStatsQuery, TelemetryPayload } from './sensor-data.schemas.js';
import { SENSOR_DATA_RECORDED_EVENT, SensorDataRecordedEvent } from './sensor-data.events.js';
import { SafeUser } from '../users/users.types.js';
import { Prisma, UserRole } from '../generated/prisma/client.js';

@Injectable()
export class SensorDataService {
    private readonly logger = new Logger(SensorDataService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly devicesService: DevicesService,
        private readonly gardensService: GardensService,
        private readonly eventEmitter: EventEmitter2,
    ) {}

    async ingestTelemetry(deviceIdentifier: string, payload: TelemetryPayload) {
        const device = await this.devicesService.findByIdentifier(deviceIdentifier);

        if (!device) {
            this.logger.warn(`Ignored telemetry from unregistered device: "${deviceIdentifier}"`);
            return null;
        }

        const record = await this.prisma.sensorData.create({
            data: {
                deviceId: device.id,
                deviceIdentifier: device.deviceIdentifier,
                temperature: payload.temperature,
                humidity: payload.humidity,
                recordedAt: payload.recordedAt ? new Date(payload.recordedAt) : new Date(),
            },
        });

        const event: SensorDataRecordedEvent = {
            id: record.id,
            gardenId: device.gardenId,
            ownerId: device.garden.ownerId,
            deviceId: device.id,
            deviceIdentifier: record.deviceIdentifier,
            temperature: record.temperature.toFixed(2),
            humidity: record.humidity.toFixed(2),
            recordedAt: record.recordedAt.toISOString(),
        };

        this.eventEmitter.emit(SENSOR_DATA_RECORDED_EVENT, event);
        return record;
    }

    async findAll(query: ListSensorDataQuery, currentUser: SafeUser) {
        const where = await this.buildAccessWhere(query, currentUser);

        return this.prisma.sensorData.findMany({
            where,
            orderBy: { recordedAt: 'desc' },
            take: query.limit,
        });
    }

    async getLatest(query: LatestSensorDataQuery, currentUser: SafeUser) {
        const where = await this.buildAccessWhere(query, currentUser);

        return this.prisma.sensorData.findFirst({
            where,
            orderBy: { recordedAt: 'desc' },
        });
    }

    async getStats(query: SensorDataStatsQuery, currentUser: SafeUser) {
        const to = query.to ? new Date(query.to) : new Date();
        const from = query.from ? new Date(query.from) : new Date(to.getTime() - 24 * 60 * 60 * 1000);
        const where = await this.buildAccessWhere(
            {
                gardenId: query.gardenId,
                deviceId: query.deviceId,
                from: from.toISOString(),
                to: to.toISOString(),
            },
            currentUser
        );

        const agg = await this.prisma.sensorData.aggregate({
            where,
            _count: { _all: true },
            _avg: { temperature: true, humidity: true },
            _min: { temperature: true, humidity: true },
            _max: { temperature: true, humidity: true },
        });

        return {
            range: {
                from: from.toISOString(),
                to: to.toISOString(),
            },
            count: agg._count._all,
            temperature: {
                avg: agg._avg.temperature?.toFixed(2) ?? null,
                min: agg._min.temperature?.toFixed(2) ?? null,
                max: agg._max.temperature?.toFixed(2) ?? null,
            },
            humidity: {
                avg: agg._avg.humidity?.toFixed(2) ?? null,
                min: agg._min.humidity?.toFixed(2) ?? null,
                max: agg._max.humidity?.toFixed(2) ?? null,
            },
        };
    }

    private async buildAccessWhere(
        filter: {
            gardenId?: string;
            deviceId?: string;
            from?: string;
            to?: string;
        },
        currentUser: SafeUser
    ): Promise<Prisma.SensorDataWhereInput> {
        if (filter.deviceId) {
            await this.devicesService.assertDeviceAccess(filter.deviceId, currentUser);
        } else if (filter.gardenId) {
            await this.gardensService.assertGardenAccess(filter.gardenId, currentUser);
        }

        const recordedAtFilter: Prisma.DateTimeFilter | undefined = filter.from || filter.to ? {
            gte: filter.from ? new Date(filter.from) : undefined,
            lte: filter.to ? new Date(filter.to) : undefined,
        } : undefined;

        return {
            ...(filter.deviceId ? {
                deviceId: filter.deviceId,
            } : filter.gardenId ? {
                device: {
                    gardenId: filter.gardenId
                }
            } : currentUser.role === UserRole.ADMIN ? {} : {
                device: {
                    garden: {
                        ownerId: currentUser.id,
                    },
                },
            }),
            ...(recordedAtFilter ? {
                recordedAt: recordedAtFilter,
            } : {}),
        };
    }
}
