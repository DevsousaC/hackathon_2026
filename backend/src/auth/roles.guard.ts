import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Papel } from '../common/enums/tipo-problema.enum';
import type { AuthenticatedRequest } from '../common/decorators/current-user.decorator';
import { ROLES_KEY } from './roles.decorator';

/** Precisa rodar depois do JwtAuthGuard, que preenche `request.user`. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const papeis = this.reflector.getAllAndOverride<Papel[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!papeis?.length) return true;

    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user || !papeis.includes(user.papel)) {
      throw new ForbiddenException('Acesso restrito a gestores');
    }
    return true;
  }
}
