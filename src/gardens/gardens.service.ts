import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { CreateGardenInput, UpdateGardenInput } from './gardens.schemas.js';
import { SafeUser } from '../users/users.types.js';
import { UserRole } from '../generated/prisma/enums.js';

const GARDEN_INCLUDE = {
    owner: {
        select: {
            id: true,
            name: true,
            email: true,
        },
    },
    _count: {
        select: {
            vegetables: true,
            devices: true,
            sales: true,
        },
    },
} as const;

@Injectable()
export class GardensService {
    constructor(private readonly prisma: PrismaService) {}

    async create(input: CreateGardenInput, currentUser: SafeUser) {
        let targetOwnerId = currentUser.id;
        if (input.ownerId && input.ownerId !== currentUser.id) {
            if (currentUser.role !== UserRole.ADMIN) {
                throw new ForbiddenException('You can only create gardens for yourself');
            }

            if (!await this.prisma.user.findUnique({
                where: {
                    id: input.ownerId,
                },
                select: {
                    id: true,
                },
            })) {
                throw new NotFoundException('Target owner user not found');
            }
            targetOwnerId = input.ownerId;
        }
        return this.prisma.garden.create({
            data: {
                name: input.name,
                ownerId: targetOwnerId,
            },
            include: GARDEN_INCLUDE,
        });
    }

    async findAll(currentUser: SafeUser) {
        const where = currentUser.role === UserRole.ADMIN ? undefined : {
            ownerId: currentUser.id,
        };

        return this.prisma.garden.findMany({
            where,
            include: GARDEN_INCLUDE,
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(gardenId: string, currentUser: SafeUser) {
        await this.assertGardenAccess(gardenId, currentUser);

        return this.prisma.garden.findUniqueOrThrow({
            where: {
                id: gardenId,
            },
            include: GARDEN_INCLUDE,
        });
    }

    async update(gardenId: string, input: UpdateGardenInput, currentUser: SafeUser) {
        await this.assertGardenAccess(gardenId, currentUser);
    
        return this.prisma.garden.update({
            where: {
                id: gardenId,
            },
            data: {
                name: input.name,
            },
            include: GARDEN_INCLUDE,
        });
    }

    async remove(gardenId: string, currentUser: SafeUser): Promise<void> {
        await this.assertGardenAccess(gardenId, currentUser);
        await this.prisma.garden.delete({
            where: {
                id: gardenId,
            },
        });
    }

    async assertGardenAccess(gardenId: string, currentUser: SafeUser) {
        const garden = await this.prisma.garden.findUnique({
            where: {
                id: gardenId,
            },
        });
        if (!garden) {
            throw new NotFoundException('Garden not found');
        }

        if (currentUser.role !== UserRole.ADMIN && garden.ownerId !== currentUser.id) {
            throw new ForbiddenException('You do not have access to this garden');
        }

        return garden
    }
}
