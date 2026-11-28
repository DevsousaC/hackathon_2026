import { Injectable } from '@nestjs/common';
import { Papel, Sexo } from '../common/enums/tipo-problema.enum';
import { DatabaseService, Queryable } from '../database/database.service';

export interface UsuarioRow {
  id: string;
  nome: string;
  email: string;
  senha_hash: string;
  cpf: string;
  sexo: Sexo | null;
  ano_nascimento: number;
  cep: string;
  numero_casa: string;
  complemento: string | null;
  papel: Papel;
  created_at: Date;
}

export interface NewUsuario {
  id: string;
  nome: string;
  email: string;
  senhaHash: string;
  cpf: string;
  sexo: Sexo | null;
  anoNascimento: number;
  cep: string;
  numeroCasa: string;
  complemento: string | null;
  createdAt: Date;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DatabaseService) {}

  findByEmail(email: string): Promise<UsuarioRow | null> {
    return this.db.queryOne<UsuarioRow>(
      `SELECT id, nome, email, senha_hash, cpf, sexo, ano_nascimento, cep,
              numero_casa, complemento, papel, created_at
         FROM usuario
        WHERE email = ?
        LIMIT 1`,
      [email],
    );
  }

  async create(u: NewUsuario, conn?: Queryable): Promise<void> {
    await this.db.execute(
      `INSERT INTO usuario
         (id, nome, email, senha_hash, cpf, sexo, ano_nascimento, cep,
          numero_casa, complemento, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.nome,
        u.email,
        u.senhaHash,
        u.cpf,
        u.sexo,
        u.anoNascimento,
        u.cep,
        u.numeroCasa,
        u.complemento,
        u.createdAt,
      ],
      conn,
    );
  }
}
