import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { EnvironmentControlService } from './environment-control.service.js';
import { uuidSchema } from '../common/schemas/uuid.schema.js';
import { type ControlLedsInput, controlLedsSchema } from './environment-control.schemas.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from '../users/users.types.js';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Environment Control')
@ApiBearerAuth()    
@Controller('environment-control')
export class EnvironmentControlController {
    constructor(private readonly environmentControlService: EnvironmentControlService) {}

    @Post('devices/:deviceId/leds')
    @HttpCode(HttpStatus.ACCEPTED)
    controlLeds(
        @Param('deviceId', { schema: uuidSchema }) deviceId: string,
        @Body({ schema: controlLedsSchema }) body: ControlLedsInput,
        @CurrentUser() user: SafeUser
    ) {
        return this.environmentControlService.controlLeds(deviceId, body, user);
    }
}
