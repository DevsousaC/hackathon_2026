import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedRequest } from '../common/decorators/current-user.decorator';
import { Papel } from '../common/enums/status.enum';

interface JwtPayload {
  /** `usuarios.id_usuario` como string (padrão do JWT). */
  sub: string;
  papel?: Papel;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);
    if (!token) throw new UnauthorizedException('Token ausente');

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token);
      const id = Number(payload?.sub);
      if (!Number.isInteger(id) || id <= 0) throw new Error('sub inválido');
      request.user = {
        id,
        papel: payload.papel === Papel.GESTOR ? Papel.GESTOR : Papel.CIDADAO,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido ou expirado');
    }
  }

  private extractToken(request: AuthenticatedRequest): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
