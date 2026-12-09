import { type UserRole } from "../generated/prisma/enums.js";
import { type SafeUser } from "../users/users.types.js";

export interface JwtPayload {
    sub: string;
    email: string;
    role: UserRole;
}

export interface AuthResponse {
    user: SafeUser;
    accessToken: string;
}