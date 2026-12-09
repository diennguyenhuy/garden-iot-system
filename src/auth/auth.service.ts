import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service.js';
import type { JwtPayload, AuthResponse } from './auth.types.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { type SafeUser } from '../users/users.types.js';

const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
    ) {}

    async register(input: RegisterInput): Promise<AuthResponse> {
        const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);

        const user = await this.usersService.create({
            email: input.email,
            name: input.name,
            passwordHash,
        });

        const accessToken = await this.signAccessToken(user);
        return {
            user,
            accessToken,
        };
    }

    async login(input: LoginInput): Promise<AuthResponse> {
        const user = await this.usersService.findByEmailWithPassword(input.email);
        if (!user || !await bcrypt.compare(input.password, user.password)) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const { password: _, ...safeUser } = user;

        const accessToken = await this.signAccessToken(safeUser);

        return {
            user: safeUser,
            accessToken,
        };
    }

    private async signAccessToken(user: SafeUser): Promise<string> {
        const payload: JwtPayload = {
            sub: user.id,
            email: user.email,
            role: user.role,
        };

        return this.jwtService.signAsync(payload);
    }
}
