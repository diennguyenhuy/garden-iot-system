import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put } from '@nestjs/common';
import { GardensService } from './gardens.service.js';
import { type CreateGardenInput, createGardenSchema, type UpdateGardenInput, updateGardenSchema } from './gardens.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Gardens')
@ApiBearerAuth()
@Controller('gardens')
export class GardensController {
    constructor(private readonly gardensService: GardensService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(@Body({ schema: createGardenSchema }) body: CreateGardenInput, @CurrentUser() user: SafeUser) {
        return this.gardensService.create(body, user);
    }

    @Get()
    findAll(@CurrentUser() user: SafeUser) {
        return this.gardensService.findAll(user);
    }

    @Get(':id')
    findOne(@Param('id', { schema: uuidSchema }) id: string, @CurrentUser() user: SafeUser) {
        return this.gardensService.findOne(id, user);
    }

    @Put(':id')
    update(@Param('id', { schema: uuidSchema }) id: string, @Body({ schema: updateGardenSchema }) body: UpdateGardenInput, @CurrentUser() user: SafeUser) {
        return this.gardensService.update(id, body, user);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(@Param('id', { schema: uuidSchema }) id: string, @CurrentUser() user: SafeUser) {
        return this.gardensService.remove(id, user);
    }
}
