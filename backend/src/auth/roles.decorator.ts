import { SetMetadata } from '@nestjs/common';
import { Papel } from '../common/enums/status.enum';

export const ROLES_KEY = 'roles';

/** Papéis aceitos na rota. Use junto com `@UseGuards(JwtAuthGuard, RolesGuard)`. */
export const Roles = (...papeis: Papel[]) => SetMetadata(ROLES_KEY, papeis);
