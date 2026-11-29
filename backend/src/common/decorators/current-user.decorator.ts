import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { Papel } from '../enums/status.enum';

export interface AuthUser {
  id: number;
  papel: Papel;
}

export type AuthenticatedRequest = Request & { user?: AuthUser };

/** Lê o usuário que o JwtAuthGuard colocou em `request.user`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | undefined =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().user,
);
