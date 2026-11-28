import { ConflictException, Injectable } from '@nestjs/common';
import { hash } from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { CepRepository } from '../cep/cep.repository';
import { ER_DUP_ENTRY } from '../database/database.constants';
import { DatabaseService } from '../database/database.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersRepository, UsuarioRow } from './users.repository';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    private readonly db: DatabaseService,
    private readonly users: UsersRepository,
    private readonly ceps: CepRepository,
  ) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const id = randomUUID();
    const createdAt = new Date();
    const senhaHash = await hash(dto.senha, BCRYPT_ROUNDS);

    try {
      await this.db.transaction(async (conn) => {
        await this.ceps.ensureExists(dto.cep, conn);
        await this.users.create(
          {
            id,
            nome: dto.nome,
            email: dto.email,
            senhaHash,
            cpf: dto.cpf,
            sexo: dto.sexo ?? null,
            anoNascimento: dto.anoNascimento,
            cep: dto.cep,
            numeroCasa: dto.numeroCasa,
            complemento: dto.complemento ?? null,
            createdAt,
          },
          conn,
        );
      });
    } catch (err) {
      throw this.translateError(err);
    }

    return { id, nome: dto.nome, email: dto.email, createdAt };
  }

  findByEmail(email: string): Promise<UsuarioRow | null> {
    return this.users.findByEmail(email);
  }

  private translateError(err: unknown): unknown {
    const e = err as { code?: string; message?: string };
    if (e?.code !== ER_DUP_ENTRY) return err;

    if (e.message?.includes('uq_usuario_email')) {
      return new ConflictException('E-mail já cadastrado');
    }
    if (e.message?.includes('uq_usuario_cpf')) {
      return new ConflictException('CPF já cadastrado');
    }
    return new ConflictException('Usuário já cadastrado');
  }
}
