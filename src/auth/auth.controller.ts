import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { type LoginInput, loginSchema, type RegisterInput, registerSchema } from './auth.schemas.js';
import { AuthResponse } from './auth.types.js';
import { Public } from '../common/decorators/public.decorator.js';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Public()
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    register(@Body({ schema: registerSchema }) body: RegisterInput): Promise<AuthResponse> {
        return this.authService.register(body);
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    login(@Body({ schema: loginSchema }) body: LoginInput): Promise<AuthResponse> {
        return this.authService.login(body);
    }
}
