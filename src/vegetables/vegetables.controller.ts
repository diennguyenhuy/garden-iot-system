import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query } from '@nestjs/common';
import { VegetablesService } from './vegetables.service.js';
import { type CreateVegetableInput, createVegetableSchema, type ListVegetablesQuery, listVegetablesQuerySchema, type UpdateVegetableInput, type UpdateVegetablePriceInput, updateVegetablePriceSchema, updateVegetableSchema } from './vegetables.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Vegetables')
@ApiBearerAuth()
@Controller('vegetables')
export class VegetablesController {
    constructor(private readonly vegetablesService: VegetablesService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(
        @Body({ schema: createVegetableSchema }) body: CreateVegetableInput,
        @CurrentUser() user: SafeUser,
    ) {
        return this.vegetablesService.create(body, user);
    }

    @Get()
    findAll(
        @Query({ schema: listVegetablesQuerySchema }) query: ListVegetablesQuery,
        @CurrentUser() user: SafeUser
    ) {
        return this.vegetablesService.findAll(query, user);
    }

    @Get(':id')
    findOne(
        @Param('id', { schema: uuidSchema }) id: string,
        @CurrentUser() user: SafeUser
    ) {
        return this.vegetablesService.findOne(id, user);
    }

    @Put(':id')
    update(
        @Param('id', { schema: uuidSchema }) id: string,
        @Body({ schema: updateVegetableSchema }) body: UpdateVegetableInput,
        @CurrentUser() user: SafeUser
    ) {
        return this.vegetablesService.update(id, body, user);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(
        @Param('id', { schema: uuidSchema }) id: string,
        @CurrentUser() user: SafeUser
    ) {
        return this.vegetablesService.remove(id, user);
    }

    @Get(':id/price')
    getPriceHistory(
        @Param('id', { schema: uuidSchema }) id: string,
        @CurrentUser() user: SafeUser
    ) {
        return this.vegetablesService.getPriceHistory(id, user);
    }

    @Post(':id/price')
    @HttpCode(HttpStatus.OK)
    setPrice(
        @Param('id', { schema: uuidSchema }) id: string,
        @Body({ schema: updateVegetablePriceSchema }) body: UpdateVegetablePriceInput,
        @CurrentUser() user: SafeUser,
    ) {
        return this.vegetablesService.updatePrice(id, body, user);
    }

    @Put(':id/price')
    updatePrice(
        @Param('id', { schema: uuidSchema }) id: string,
        @Body({ schema: updateVegetablePriceSchema }) body: UpdateVegetablePriceInput,
        @CurrentUser() user: SafeUser,
    ) {
        return this.vegetablesService.updatePrice(id, body, user);
    }
}
