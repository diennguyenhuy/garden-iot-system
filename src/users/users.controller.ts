import { Controller, Get } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { type SafeUser } from './users.types.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/prisma/enums.js';

@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get('me')
    getProfile(@CurrentUser() user: SafeUser): SafeUser {
        return user;
    }

    @Get()
    @Roles(UserRole.ADMIN)
    findAll(): Promise<SafeUser[]> {
        return this.usersService.findAll();
    }
}
