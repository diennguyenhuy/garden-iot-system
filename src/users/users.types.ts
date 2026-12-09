import { Prisma, type UserRole } from "../generated/prisma/client.js";

export const SAFE_USER_SELECT = {
    id: true,
    email: true,
    name: true,
    role: true,
    createdAt: true,
    updatedAt: true,
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{
    select: typeof SAFE_USER_SELECT,
}>;

export interface CreateUserInput {
    email: string;
    name: string;
    passwordHash: string;
    role?: UserRole;
}