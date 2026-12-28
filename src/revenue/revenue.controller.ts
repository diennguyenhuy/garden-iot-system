import { Controller, Get, Query } from '@nestjs/common';
import { RevenueService } from './revenue.service.js';
import { type RevenueBreakdownQuery, revenueBreakdownQuerySchema, type RevenueByGardenQuery, revenueByGardenSchema, type RevenueSummaryQuery, revenueSummaryQuerySchema } from './revenue.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Revenue')
@ApiBearerAuth()
@Controller('revenue')
export class RevenueController {
    constructor(private readonly revenueService: RevenueService) {}

    @Get('summary')
    getSummary(
        @Query({ schema: revenueSummaryQuerySchema }) query: RevenueSummaryQuery,
        @CurrentUser() user: SafeUser
    ) {
        return this.revenueService.getSummary(query, user);
    }

    @Get('breakdown')
    getBreakdown(
        @Query({ schema: revenueBreakdownQuerySchema }) query: RevenueBreakdownQuery,
        @CurrentUser() user: SafeUser
    ) {
        return this.revenueService.getBreakdown(query, user);
    }

    @Get('by-garden')
    getByGarden(
        @Query({ schema: revenueByGardenSchema}) query: RevenueByGardenQuery,
        @CurrentUser() user: SafeUser
    ) {
        return this.revenueService.getByGarden(query, user);
    }
}
