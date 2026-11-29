import { Injectable } from '@nestjs/common';
import { Papel, Sexo } from '../common/enums/status.enum';
import { DatabaseService, Queryable } from '../database/database.service';

export interface UsuarioRow {
  id_usuario: number;
  cpf: string | null;
  senha_hash: string | null;
  papel: Papel;
  nome: string | null;
  cep: string | null;
  sexo: string | null;
  numero_casa: string | null;
  complemento: string | null;
}

export interface NewUsuario {
  cpf: string;
  senhaHash: string;
  nome: string;
  cep: string;
  sexo: Sexo | null;
  numeroCasa: string;
  complemento: string | null;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DatabaseService) {}

  findByCpf(cpf: string): Promise<UsuarioRow | null> {
    return this.db.queryOne<UsuarioRow>(
      `SELECT id_usuario, cpf, senha_hash, papel, nome, cep, sexo, numero_casa, complemento
         FROM usuarios
        WHERE cpf = ?
        LIMIT 1`,
      [cpf],
    );
  }

  findById(id: number): Promise<UsuarioRow | null> {
    return this.db.queryOne<UsuarioRow>(
      `SELECT id_usuario, cpf, senha_hash, papel, nome, cep, sexo, numero_casa, complemento
         FROM usuarios
        WHERE id_usuario = ?
        LIMIT 1`,
      [id],
    );
  }

  async updatePapel(id: number, papel: Papel): Promise<void> {
    await this.db.execute(
      'UPDATE usuarios SET papel = ? WHERE id_usuario = ?',
      [papel, id],
    );
  }

  /** Devolve o `id_usuario` gerado. */
  async create(u: NewUsuario, conn?: Queryable): Promise<number> {
    const result = await this.db.execute(
      `INSERT INTO usuarios (cpf, senha_hash, nome, cep, sexo, numero_casa, complemento)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [u.cpf, u.senhaHash, u.nome, u.cep, u.sexo, u.numeroCasa, u.complemento],
      conn,
    );
    return result.insertId;
  }
}
