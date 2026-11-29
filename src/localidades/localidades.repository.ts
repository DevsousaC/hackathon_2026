import { Injectable } from '@nestjs/common';
import { DatabaseService, Queryable } from '../database/database.service';

export interface Localidade {
  cep: string;
  logradouro: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
}

interface LocalidadeRow {
  cep: string;
  logradouro: string | null;
  bairro: string | null;
  cidade: string | null;
  UF: string | null;
}

/** Limites das colunas de `localidades`. */
const MAX = { logradouro: 100, bairro: 50, cidade: 50 };

const cut = (v: string | null, max: number) =>
  v ? v.trim().slice(0, max) || null : null;

@Injectable()
export class LocalidadesRepository {
  constructor(private readonly db: DatabaseService) {}

  async findByCep(cep: string): Promise<Localidade | null> {
    const row = await this.db.queryOne<LocalidadeRow>(
      'SELECT cep, logradouro, bairro, cidade, UF FROM localidades WHERE cep = ? LIMIT 1',
      [cep],
    );
    return row
      ? {
          cep: row.cep,
          logradouro: row.logradouro,
          bairro: row.bairro,
          cidade: row.cidade,
          uf: row.UF,
        }
      : null;
  }

  /**
   * Cria a localidade (FK de `ocorrencias.cep`) ou completa os campos vazios.
   * Nunca sobrescreve o que a equipe já preencheu.
   */
  async save(l: Localidade, conn?: Queryable): Promise<void> {
    await this.db.execute(
      `INSERT INTO localidades (cep, logradouro, bairro, cidade, UF)
       VALUES (?, ?, ?, ?, ?) AS novo
       ON DUPLICATE KEY UPDATE
         logradouro = COALESCE(localidades.logradouro, novo.logradouro),
         bairro     = COALESCE(localidades.bairro, novo.bairro),
         cidade     = COALESCE(localidades.cidade, novo.cidade),
         UF         = COALESCE(localidades.UF, novo.UF)`,
      [
        l.cep,
        cut(l.logradouro, MAX.logradouro),
        cut(l.bairro, MAX.bairro),
        cut(l.cidade, MAX.cidade),
        cut(l.uf, 2),
      ],
      conn,
    );
  }
}
