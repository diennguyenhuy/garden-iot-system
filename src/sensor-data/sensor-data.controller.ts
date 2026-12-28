import { Controller, Get, Query } from '@nestjs/common';
import { SensorDataService } from './sensor-data.service.js';
import { type LatestSensorDataQuery, latestSensorDataQuerySchema, type ListSensorDataQuery, listSensorDataQuerySchema, type SensorDataStatsQuery, sensorDataStatsQuerySchema } from './sensor-data.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Sensor Data')
@ApiBearerAuth()
@Controller('sensor-data')
export class SensorDataController {
    constructor(private readonly sensorDataService: SensorDataService) {}

    @Get()
    findAll(@Query({ schema: listSensorDataQuerySchema }) query: ListSensorDataQuery, @CurrentUser() user: SafeUser) {
        return this.sensorDataService.findAll(query, user);
    }

    @Get('latest')
    getLatest(@Query({ schema: latestSensorDataQuerySchema }) query: LatestSensorDataQuery, @CurrentUser() user: SafeUser) {
        return this.sensorDataService.getLatest(query, user);
    }

    @Get('stats')
    getStats(@Query({ schema: sensorDataStatsQuerySchema }) query: SensorDataStatsQuery, @CurrentUser() user: SafeUser) {
        return this.sensorDataService.getStats(query, user);
    }
}
