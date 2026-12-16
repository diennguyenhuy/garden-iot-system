import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { CreateVegetableInput, ListVegetablesQuery, UpdateVegetableInput, UpdateVegetablePriceInput } from './vegetables.schemas.js';
import { SafeUser } from '../users/users.types.js';
import { UserRole } from '../generated/prisma/enums.js';

const VEGETABLE_INCLUDE = {
    garden: {
        select: {
            id: true,
            name: true,
            ownerId: true,
        },
    },
} as const;

@Injectable()
export class VegetablesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly gardensService: GardensService,
    ) {}

    async create(input: CreateVegetableInput, currentUser: SafeUser) {
        await this.gardensService.assertGardenAccess(input.gardenId, currentUser);

        const now = new Date();

        return this.prisma.$transaction(async (tx) => {
            const vegetable = await tx.vegetable.create({
                data: {
                    gardenId: input.gardenId,
                    name: input.name,
                    quantityImported: input.quantityImported,
                    quantitySold: 0,
                    sellingPrice: input.sellingPrice,
                },
                include: VEGETABLE_INCLUDE,
            });

            await tx.vegetablePrice.create({
                data: {
                    vegetableId: vegetable.id,
                    vegetableName: vegetable.name,
                    price: input.sellingPrice,
                    effectiveFrom: now,
                    effectiveTo: null,
                },
            });

            return vegetable;
        });
    }

    async findAll(query: ListVegetablesQuery, currentUser: SafeUser) {
        if (query.gardenId) {
            await this.gardensService.assertGardenAccess(query.gardenId, currentUser);

            return this.prisma.vegetable.findMany({
                where: {
                    gardenId: query.gardenId,
                },
                include: VEGETABLE_INCLUDE,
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

        return this.prisma.vegetable.findMany({
            where,
            include: VEGETABLE_INCLUDE,
            orderBy: {
                createdAt: 'desc',
            },
        });
    }

    async findOne(vegetableId: string, currentUser: SafeUser) {
        return this.assertVegetableAccess(vegetableId, currentUser);
    }

    async update(vegetableId: string, input: UpdateVegetableInput, currentUser: SafeUser) {
        const existing = await this.assertVegetableAccess(vegetableId, currentUser);

        const nextImported = input.quantityImported ?? existing.quantityImported;
        const nextSold = input.quantitySold ?? existing.quantitySold;

        if (nextSold > nextImported) {
            throw new BadRequestException('Quantity sold cannot exceed quantity imported');
        }

        return this.prisma.vegetable.update({
            where: {
                id: vegetableId,
            },
            data: {
                name: input.name,
                quantityImported: input.quantityImported,
                quantitySold: input.quantitySold,
            },
            include: VEGETABLE_INCLUDE,
        });
    }

    async remove(vegetableId: string, currentUser: SafeUser): Promise<void> {
        await this.assertVegetableAccess(vegetableId, currentUser);
        await this.prisma.vegetable.delete({
            where: {
                id: vegetableId,
            },
        });
    }

    async getPriceHistory(vegetableId: string, currentUser: SafeUser) {
        const vegetable = await this.assertVegetableAccess(vegetableId, currentUser);

        const history = await this.prisma.vegetablePrice.findMany({
            where: {
                vegetableId,
            },
            orderBy: {
                effectiveFrom: 'desc',
            },
        });

        return {
            vegetableId: vegetable.id,
            vegetableName: vegetable.name,
            currentPrice: vegetable.sellingPrice,
            history,
        };
    }

    async updatePrice(vegetableId: string, input: UpdateVegetablePriceInput, currentUser: SafeUser) {
        const existing = await this.assertVegetableAccess(vegetableId, currentUser);
        return this.prisma.$transaction(async (tx) => {
            const activePrice = await tx.vegetablePrice.findFirst({
                where: {
                    vegetableId,
                    effectiveTo: null,
                },
                orderBy: {
                    effectiveFrom: 'desc',
                },
            });

            let effectiveAt = new Date();
            if (activePrice && effectiveAt <= activePrice.effectiveFrom) {
                effectiveAt = new Date(activePrice.effectiveFrom.getTime() + 1);
            }

            if (activePrice) {
                await tx.vegetablePrice.update({
                    where: {
                        id: activePrice.id,
                    },
                    data: {
                        effectiveTo: effectiveAt,
                    },
                });
            }

            const newPriceRecord = await tx.vegetablePrice.create({
                data: {
                    vegetableId,
                    vegetableName: existing.name,
                    price: input.price,
                    effectiveFrom: effectiveAt,
                    effectiveTo: null,
                },
            });

            const updatedVegetable = await tx.vegetable.update({
                where: {
                    id: vegetableId,
                },
                data: {
                    sellingPrice: input.price,
                },
                include: VEGETABLE_INCLUDE,
            });

            return {
                vegetable: updatedVegetable,
                priceRecord: newPriceRecord,
            };
        });
    }

    async assertVegetableAccess(vegetableId: string, currentUser: SafeUser) {
        const vegetable = await this.prisma.vegetable.findUnique({
            where: {
                id: vegetableId,
            },
            include: VEGETABLE_INCLUDE,
        });

        if (!vegetable) {
            throw new NotFoundException('Vegetable not found');
        }

        if (currentUser.role !== UserRole.ADMIN && vegetable.garden.ownerId !== currentUser.id) {
            throw new ForbiddenException('You do not have access to this vegetable');
        }
        return vegetable;
    }
}
