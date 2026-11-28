import { SetMetadata } from '@nestjs/common';
import { Papel } from '../common/enums/tipo-problema.enum';

export const ROLES_KEY = 'roles';

/** Papéis que podem acessar a rota. Use junto com JwtAuthGuard + RolesGuard. */
export const Roles = (...papeis: Papel[]) => SetMetadata(ROLES_KEY, papeis);
