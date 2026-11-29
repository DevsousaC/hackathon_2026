import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { hash } from 'bcrypt';
import { ER_DUP_ENTRY } from '../database/database.constants';
import { Papel } from '../common/enums/status.enum';
import { CreateUserDto } from './dto/create-user.dto';
import { UsuarioPapelDto } from './dto/update-papel.dto';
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

  /**
   * Gestor promove cidadão a gestor ou rebaixa gestor. Ninguém rebaixa a si
   * mesmo, para o sistema nunca ficar sem gestor. Vale no próximo login.
   */
  async updatePapel(
    gestorId: number,
    id: number,
    papel: Papel,
  ): Promise<UsuarioPapelDto> {
    if (id === gestorId && papel !== Papel.GESTOR) {
      throw new ConflictException('Um gestor não pode rebaixar a si mesmo');
    }
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundException('Usuário não encontrado');
    if (user.papel !== papel) await this.users.updatePapel(id, papel);
    return { id, nome: user.nome, papel };
  }

  findByCpf(cpf: string): Promise<UsuarioRow | null> {
    return this.users.findByCpf(cpf);
  }
}
