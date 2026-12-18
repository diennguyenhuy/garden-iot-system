import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { CreateSaleInput, ListSalesQuery } from './sales.schemas.js';
import { SafeUser } from '../users/users.types.js';
import { Prisma, UserRole } from '../generated/prisma/client.js';

const SALE_INCLUDE = {
    items: true,
    garden: {
        select: {
            id: true,
            name: true,
            ownerId: true,
        },
    },
} as const;

@Injectable()
export class SalesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly gardensService: GardensService
    ) {}

    async create(input: CreateSaleInput, currentUser: SafeUser) {
        const garden =  await this.gardensService.assertGardenAccess(input.gardenId, currentUser);
        const vegetableIds = input.items.map(i => i.vegetableId);
        const soldAt = input.soldAt ? new Date(input.soldAt) : new Date();

        return this.prisma.$transaction(async (tx) => {
            const vegetables = await tx.vegetable.findMany({
                where: {
                    id: {
                        in: vegetableIds,
                    },
                },
            });

            const vegetableMap = new Map(vegetables.map(v => [v.id, v]));

            let totalAmount =  new Prisma.Decimal(0);
            const saleItemsToCreate: Prisma.SaleItemCreateWithoutSaleInput[] = [];

            for (const item of input.items) {
                const vegetable = vegetableMap.get(item.vegetableId);
                if (!vegetable) {
                    throw new NotFoundException(`Vegetable ${item.vegetableId} not found`);
                }
                if (vegetable.gardenId !== garden.id) {
                    throw new BadRequestException(`Vegetable "${vegetable.name}" does not belong to this garden`);
                }

                const available = vegetable.quantityImported - vegetable.quantitySold;
                if (item.quantity > available) {
                    throw new BadRequestException(`Insufficient stock for "${vegetable.name}": requested ${item.quantity}, available ${available}`);
                }

                totalAmount = totalAmount.add(vegetable.sellingPrice.mul(item.quantity));
                saleItemsToCreate.push({
                    vegetable: {
                        connect: {
                            id: vegetable.id,
                        },
                    },
                    vegetableName: vegetable.name,
                    quantity: item.quantity,
                    unitPrice: vegetable.sellingPrice,
                });
            }

            for (const item of input.items) {
                await tx.vegetable.update({
                    where: {
                        id: item.vegetableId,
                    },
                    data: {
                        quantitySold: {
                            increment: item.quantity,
                        },
                    },
                });
            }

            return tx.sale.create({
                data: {
                    gardenId: garden.id,
                    gardenName: garden.name,
                    totalAmount,
                    soldAt,
                    items: {
                        create: saleItemsToCreate,
                    },
                },
                include: SALE_INCLUDE,
            });
        });
    }

    async findAll(query: ListSalesQuery, currentUser: SafeUser) {
        if (query.gardenId) {
            await this.gardensService.assertGardenAccess(query.gardenId, currentUser);
        }

        const soldAtFilter: Prisma.DateTimeFilter | undefined = query.from || query.to ?
            {
                gte: query.from ? new Date(query.from) : undefined,
                lte: query.to ? new Date(query.to) : undefined,
            } : undefined;
        
        const where: Prisma.SaleWhereInput = {
            ...(query.gardenId ? {
                gardenId: query.gardenId,
            } : currentUser.role === UserRole.ADMIN ? {} : {
                garden: {
                    ownerId: currentUser.id,
                },
            }),
            ...(soldAtFilter ? {
                soldAt: soldAtFilter,
            } : {})
        };

        return this.prisma.sale.findMany({
            where,
            include: SALE_INCLUDE,
            orderBy: {
                soldAt: 'desc',
            },
        });
    }

    async findOne(saleId: string, currentUser: SafeUser) {
        const sale = await this.prisma.sale.findUnique({
            where: { id: saleId },
            include: SALE_INCLUDE,
        });

        if (!sale) {
            throw new NotFoundException('Sale not found');
        }

        const isOwner = sale.garden?.ownerId === currentUser.id;
        if (currentUser.role !== UserRole.ADMIN && !isOwner) {
            throw new ForbiddenException('You do not have access to this sale');
        }

        return sale;
    }
}
