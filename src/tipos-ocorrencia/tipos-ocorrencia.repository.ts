import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface TipoOcorrencia {
  id: number;
  descricao: string | null;
  idDepartamento: number;
  departamento: string;
}

interface TipoRow {
  id_tipo_ocorr: number;
  descricao_tipo: string | null;
  id_departamento: number;
  nome_departamento: string;
}

const SELECT_TIPOS = `
  SELECT t.id_tipo_ocorr, t.descricao_tipo, d.id_departamento, d.nome_departamento
    FROM tipos_ocorrencias t
    JOIN departamentos d ON d.id_departamento = t.id_departamento`;

const toTipo = (r: TipoRow): TipoOcorrencia => ({
  id: r.id_tipo_ocorr,
  descricao: r.descricao_tipo,
  idDepartamento: r.id_departamento,
  departamento: r.nome_departamento,
});

@Injectable()
export class TiposOcorrenciaRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<TipoOcorrencia[]> {
    const rows = await this.db.query<TipoRow>(
      `${SELECT_TIPOS} ORDER BY t.descricao_tipo`,
    );
    return rows.map(toTipo);
  }

  async findById(id: number): Promise<TipoOcorrencia | null> {
    const row = await this.db.queryOne<TipoRow>(
      `${SELECT_TIPOS} WHERE t.id_tipo_ocorr = ? LIMIT 1`,
      [id],
    );
    return row ? toTipo(row) : null;
  }
}
