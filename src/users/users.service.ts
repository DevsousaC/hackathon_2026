import { ConflictException, Injectable } from '@nestjs/common';
import { hash } from 'bcrypt';
import { ER_DUP_ENTRY } from '../database/database.constants';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UsersRepository, UsuarioRow } from './users.repository';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  async create(dto: CreateUserDto): Promise<UserResponseDto> {
    const senhaHash = await hash(dto.senha, BCRYPT_ROUNDS);

    try {
      // `usuarios.cep` não tem FK, então não precisa criar a localidade.
      const id = await this.users.create({
        cpf: dto.cpf,
        senhaHash,
        nome: dto.nome,
        cep: dto.cep,
        sexo: dto.sexo ?? null,
        numeroCasa: dto.numeroCasa,
        complemento: dto.complemento ?? null,
      });
      return { id, nome: dto.nome };
    } catch (err) {
      // Única UNIQUE da tabela (além da PK) é `cpf`.
      if ((err as { code?: string })?.code === ER_DUP_ENTRY) {
        throw new ConflictException('CPF já cadastrado');
      }
      throw err;
    }
  }

  findByCpf(cpf: string): Promise<UsuarioRow | null> {
    return this.users.findByCpf(cpf);
  }
}
