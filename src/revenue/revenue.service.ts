import { Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { GardensService } from '../gardens/gardens.service.js';
import { RevenueBreakdownQuery, RevenueByGardenQuery, RevenuePeriod, RevenueSummaryQuery } from './revenue.schemas.js';
import { SafeUser } from '../users/users.types.js';
import { Prisma, UserRole } from '../generated/prisma/client.js';

interface BreakdownRow {
    bucket: Date;
    totalRevenue: string;
    saleCount: number;
}

interface ByGardenRow {
    gardenId: string | null;
    gardenName: string;
    totalRevenue: string;
    saleCount: number;
}

@Injectable()
export class RevenueService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly gardensService: GardensService
    ) {}

    async getSummary(query: RevenueSummaryQuery, currentUser: SafeUser) {
        if (query.gardenId) {
            await this.gardensService.assertGardenAccess(query.gardenId, currentUser);
        }

        const { from, to } = resolePeriodRange(query.period, query.date);
        const where: Prisma.SaleWhereInput = {
            soldAt: {
                gte: from,
                lt: to,
            },
            ...(query.gardenId ? {
                gardenId: query.gardenId,
            } : currentUser.role === UserRole.ADMIN ? {} : {
                garden: {
                    ownerId: currentUser.id,
                },
            }),
        };

        const agg = await this.prisma.sale.aggregate({
            where,
            _sum: {
                totalAmount: true,
            },
            _count: {
                _all: true,
            },
        });

        return {
            period: query.period,
            range: {
                from: from.toISOString(),
                to: to.toISOString(),
            },
            gardenId: query.gardenId ?? null,
            totalRevenue: (agg._sum.totalAmount ?? new Prisma.Decimal(0)).toFixed(2),
            saleCount: agg._count._all,
        };
    }

    async getBreakdown(query: RevenueBreakdownQuery, currentUser: SafeUser) {
        if (query.gardenId) {
            await this.gardensService.assertGardenAccess(query.gardenId, currentUser);
        }

        const to = query.to ? new Date(query.to) : new Date();
        const from = query.from ? new Date(query.from) : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        const conditions: Prisma.Sql[] = [
            Prisma.sql`s.sold_at >= ${from}`,
            Prisma.sql`s.sold_at <= ${to}`,
        ];

        if (query.gardenId) {
            conditions.push(Prisma.sql`s.garden_id = ${query.gardenId}::uuid`);
        } else if (currentUser.role !== UserRole.ADMIN) {
            conditions.push(Prisma.sql`g.owner_id = ${currentUser.id}::uuid`);
        }

        const whereClause = Prisma.join(conditions, ' AND ');

        const rows = await this.prisma.$queryRaw<BreakdownRow[]>`
            SELECT
                DATE_TRUNC(${query.groupBy}, s.sold_at AT TIME ZONE 'UTC') AS "bucket",
                COALESCE(SUM(s.total_amount), 0)::text AS "totalRevenue",
                COUNT(*)::int AS "saleCount"
            FROM sales s
            LEFT JOIN gardens g ON g.id = s.garden_id
            WHERE ${whereClause}
            GROUP BY 1
            ORDER BY 1 ASC
        `;

        return {
            groupBy: query.groupBy,
            range: {
                from: from.toISOString(),
                to: to.toISOString(),
            },
            gardenId: query.gardenId ?? null,
            items: rows.map(r => ({
                bucket: new Date(r.bucket).toISOString(),
                totalRevenue: new Prisma.Decimal(r.totalRevenue).toFixed(2),
                saleCount: r.saleCount,
            })),
        };
    }

    async getByGarden(query: RevenueByGardenQuery, currentUser: SafeUser) {
        const conditions: Prisma.Sql[] = [];

        if (query.from) {
            conditions.push(Prisma.sql`s.sold_at >= ${new Date(query.from)}`);
        }
        if (query.to) {
            conditions.push(Prisma.sql`s.sold_at <= ${new Date(query.to)}`);
        }
        if (currentUser.role !== UserRole.ADMIN) {
            conditions.push(Prisma.sql`g.owner_id = ${currentUser.id}::uuid`);
        }

        const whereClause = conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;

        const rows = await this.prisma.$queryRaw<ByGardenRow[]>`
            SELECT
                s.garden_id AS "gardenId",
                s.garden_name AS "gardenName",
                COALESCE(SUM(s.total_amount), 0)::text AS "totalRevenue",
                COUNT(*)::int AS "saleCount"
            FROM sales s
            LEFT JOIN gardens g ON g.id = s.garden_id
            ${whereClause}
            GROUP BY s.garden_id, s.garden_name
            ORDER BY SUM(s.total_amount) DESC
        `;

        return {
            range: {
                from: query.from ?? null,
                to: query.to ?? null,
            },
            items: rows.map(r => ({
                gardenId: r.gardenId,
                gardenName: r.gardenName,
                totalRevenue: new Prisma.Decimal(r.totalRevenue).toFixed(2),
                saleCount: r.saleCount,
            })),
        };
    }
}

function resolePeriodRange(period: RevenuePeriod, dateStr?: string): { from: Date, to: Date} {
    const base = dateStr ? new Date(`${dateStr}T00:00:00.000Z`) : new Date();
    const year = base.getUTCFullYear();
    const month = base.getUTCMonth();
    const day = base.getUTCDate();

    if (period === 'day') {
        const from =  new Date(Date.UTC(year, month, day));
        const to = new Date(Date.UTC(year, month, day + 1));
        return { from, to };
    }

    if (period === 'week') {
        const dayOfWeek =  base.getUTCDay();
        const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const from = new Date(Date.UTC(year, month, day + diffToMonday));
        const to = new Date(Date.UTC(year, month, day + diffToMonday + 7));
        return { from, to };
    }

    const from = new Date(Date.UTC(year, month, 1));
    const to = new Date(Date.UTC(year, month + 1, 1));
    return { from, to };
}