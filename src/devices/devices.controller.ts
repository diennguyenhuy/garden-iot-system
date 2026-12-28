import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, Put, Delete } from '@nestjs/common';
import { DevicesService } from './devices.service.js';
import { type CreateDeviceInput, createDeviceSchema, type ListDevicesQuery, listDevicesQuerySchema, type UpdateDeviceInput, updateDeviceSchema } from './devices.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Devices')
@ApiBearerAuth()
@Controller('devices')
export class DevicesController {
    constructor(private readonly devicesService: DevicesService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    create(@Body({ schema: createDeviceSchema }) body: CreateDeviceInput, @CurrentUser() user: SafeUser) {
        return this.devicesService.create(body, user);
    }

    @Get()
    findAll(@Query({ schema: listDevicesQuerySchema }) query: ListDevicesQuery, @CurrentUser() user: SafeUser) {
        return this.devicesService.findAll(query, user);
    }

    @Get(':id')
    findOne(@Param('id', { schema: uuidSchema }) id: string, @CurrentUser() user: SafeUser) {
        return this.devicesService.findOne(id, user);
    }

    @Put(':id')
    update(@Param('id', { schema: uuidSchema }) id: string, @Body({ schema: updateDeviceSchema }) body: UpdateDeviceInput, @CurrentUser() user: SafeUser) {
        return this.devicesService.update(id, body, user);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    remove(@Param('id', { schema: uuidSchema }) id: string, @CurrentUser() user: SafeUser) {
        return this.devicesService.remove(id, user);
    }
}
