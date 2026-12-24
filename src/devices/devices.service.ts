import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { CreateDeviceInput, ListDevicesQuery, UpdateDeviceInput } from './devices.schemas.js';
import { SafeUser } from '../users/users.types.js';
import { Prisma, UserRole } from '../generated/prisma/client.js';

const DEVICE_INCLUDE = {
    garden: {
        select: {
            id: true,
            name: true,
            ownerId: true,
        },
    },
    _count: {
        select: {
            sensorData: true,
        }
    }
} as const;

@Injectable()
export class DevicesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly gardensService: GardensService
    ) {}

    async create(input: CreateDeviceInput, currentUser: SafeUser) {
        await this.gardensService.assertGardenAccess(input.gardenId, currentUser);

        try {
            return await this.prisma.ioTDevice.create({
                data: {
                    gardenId: input.gardenId,
                    deviceIdentifier: input.deviceIdentifier,
                },
                include: DEVICE_INCLUDE,
            });
        } catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
                throw new ConflictException('Device identifier is already registered');
            }
            throw e;
        }
    }

    async findAll(query: ListDevicesQuery, currentUser: SafeUser) {
        if (query.gardenId) {
            await this.gardensService.assertGardenAccess(query.gardenId, currentUser);
            
            return this.prisma.ioTDevice.findMany({
                where: {
                    gardenId: query.gardenId,
                },
                include: DEVICE_INCLUDE,
                orderBy: {
                    createdAt: 'desc',
                },
            });
        }

        const where = currentUser.role === UserRole.ADMIN ? undefined : {
            garden: {
                ownerId: currentUser.id,
            },
        };

        return this.prisma.ioTDevice.findMany({
            where,
            include: DEVICE_INCLUDE,
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(deviceId: string, currentUser: SafeUser) {
        return this.assertDeviceAccess(deviceId, currentUser);
    }

    async update(deviceId: string, input: UpdateDeviceInput, currentUser: SafeUser) {
        const existing = await this.assertDeviceAccess(deviceId, currentUser);

        if (input.gardenId && input.gardenId !== existing.gardenId) {
            await this.gardensService.assertGardenAccess(input.gardenId, currentUser);
        }

        try {
            return await this.prisma.ioTDevice.update({
                where: { id: deviceId, },
                data: {
                    gardenId: input.gardenId,
                    deviceIdentifier: input.deviceIdentifier,
                },
                include: DEVICE_INCLUDE,
            });
        } catch (e) {
            if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
                throw new ConflictException('Device identifier is already registered');
            }
            throw e;
        }
    }

    async remove(deviceId: string, currentUser: SafeUser): Promise<void> {
        await this.assertDeviceAccess(deviceId, currentUser);

        await this.prisma.ioTDevice.delete({
            where: {
                id: deviceId,
            },
        });
    }

    async findByIdentifier(deviceIdentifier: string) {
        return this.prisma.ioTDevice.findUnique({
            where: { deviceIdentifier },
            include: DEVICE_INCLUDE,
        });
    }

    async assertDeviceAccess(deviceId: string, currentUser: SafeUser) {
        const device = await this.prisma.ioTDevice.findUnique({
            where: { id: deviceId },
            include: DEVICE_INCLUDE,
        });

        if (!device) {
            throw new NotFoundException('IoT Device not found');
        }

        if (currentUser.role !== UserRole.ADMIN && device.garden.ownerId !== currentUser.id) {
            throw new ForbiddenException('You do not have access to this device');
        }

        return device;
    }
}
