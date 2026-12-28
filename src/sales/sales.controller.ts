import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { SalesService } from './sales.service.js';
import { type CreateSaleInput, createSaleSchema, type ListSalesQuery, listSalesQuerySchema } from './sales.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
    constructor(private readonly salesService: SalesService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(
        @Body({ schema: createSaleSchema }) body: CreateSaleInput,
        @CurrentUser() user: SafeUser,
    ) {
        return this.salesService.create(body, user);
    }

    @Get()
    findAll(
        @Query({ schema: listSalesQuerySchema }) query: ListSalesQuery,
        @CurrentUser() user: SafeUser
    ) {
        return this.salesService.findAll(query, user);
    }

    @Get(':id')
    findOne(
        @Param('id', { schema: uuidSchema }) id: string,
        @CurrentUser() user: SafeUser
    ) {
        return this.salesService.findOne(id, user);
    }
}
