import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { EnvironmentVariables } from '../config/env.validation';
import { UsersService } from '../users/users.service';
import { LoginDto, LoginResponseDto } from './dto/login.dto';

// Hash válido de uma senha aleatória: compara mesmo quando o e-mail não
// existe, para o tempo de resposta não revelar quais e-mails estão cadastrados.
const DUMMY_HASH = hashSync(randomUUID(), 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.users.findByEmail(dto.email);
    const ok = await compare(dto.senha, user?.senha_hash ?? DUMMY_HASH);

    if (!user || !ok) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      papel: user.papel,
    });
    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.config.get('JWT_EXPIRES_IN', { infer: true }),
    };
  }
}
