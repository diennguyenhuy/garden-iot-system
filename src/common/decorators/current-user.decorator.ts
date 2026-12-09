import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { SafeUser } from "../../users/users.types.js";

export const CurrentUser = createParamDecorator(
    (_: unknown, ctx: ExecutionContext): SafeUser => {
        const request = ctx.switchToHttp().getRequest<{ user: SafeUser }>();
        return request.user;
    }
);
