import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { EnvironmentVariables } from '../config/env.validation';
import { UsersService } from '../users/users.service';
import { LoginDto, LoginResponseDto } from './dto/login.dto';

// Hash válido de uma senha aleatória: compara mesmo quando o CPF não existe
// (ou não tem senha), para o tempo de resposta não revelar quem é cadastrado.
const DUMMY_HASH = hashSync(randomUUID(), 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.users.findByCpf(dto.cpf);
    // Usuários do seed têm senha_hash NULL: nunca autenticam.
    const ok = await compare(dto.senha, user?.senha_hash ?? DUMMY_HASH);

    if (!user?.senha_hash || !ok) {
      throw new UnauthorizedException('CPF ou senha inválidos');
    }

    const accessToken = await this.jwt.signAsync({
      sub: String(user.id_usuario),
      papel: user.papel,
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_EXPIRES_IN', { infer: true }),
    };
  }
}
