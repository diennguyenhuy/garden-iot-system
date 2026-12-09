import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../infrastructure/database/prisma.service.js';
import { type CreateUserInput, SAFE_USER_SELECT, type SafeUser } from './users.types.js';
import { UserRole } from '../generated/prisma/enums.js';
import { Prisma, type User } from '../generated/prisma/client.js';

@Injectable()
export class UsersService {
    constructor(private readonly prisma: PrismaService) {}

    async create(input: CreateUserInput): Promise<SafeUser> {
        const normalizedEmail = input.email.trim().toLowerCase();

        try {
            return await this.prisma.user.create({
                data: {
                    email: normalizedEmail,
                    name: input.name.trim(),
                    password: input.passwordHash,
                    role: input.role ?? UserRole.USER,
                },
                select: SAFE_USER_SELECT,
            });
        } catch (error) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == 'P2002') {
                throw new ConflictException('Email is already registered');
            }
            throw error;
        }
    }

    async findByEmailWithPassword(email: string): Promise<User | null> {
        return this.prisma.user.findUnique({
            where: {
                email: email.trim().toLowerCase(),
            }
        });
    }

    async findById(id: string): Promise<SafeUser | null> {
        return this.prisma.user.findUnique({
            where: { id },
            select: SAFE_USER_SELECT,
        });
    }

    async findAll(): Promise<SafeUser[]> {
        return this.prisma.user.findMany({
            select: SAFE_USER_SELECT,
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
}
