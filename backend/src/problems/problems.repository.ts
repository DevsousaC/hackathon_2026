import { Injectable } from '@nestjs/common';
import {
  StatusProblema,
  TipoProblema,
} from '../common/enums/tipo-problema.enum';
import { DatabaseService, Queryable } from '../database/database.service';

export interface NewProblema {
  id: string;
  usuarioId: string;
  tipoProblema: TipoProblema;
  status: StatusProblema;
  latitude: number;
  longitude: number;
  cep: string;
  descricaoVlm: string | null;
  createdAt: Date;
}

export interface NewImagem {
  id: string;
  problemaId: string;
  objectKey: string;
  mimeType: string;
  tamanhoBytes: number;
  createdAt: Date;
}

export interface NewStatusHistory {
  id: string;
  problemaId: string;
  statusAnterior: StatusProblema | null;
  statusNovo: StatusProblema;
  observacao: string | null;
  alteradoPor: string;
  createdAt: Date;
}

export interface StatusHistoryRow {
  id: string;
  problema_id: string;
  status_anterior: StatusProblema | null;
  status_novo: StatusProblema;
  observacao: string | null;
  alterado_por: string;
  created_at: Date;
}

@Injectable()
export class ProblemsRepository {
  constructor(private readonly db: DatabaseService) {}

  async create(p: NewProblema, conn?: Queryable): Promise<void> {
    await this.db.execute(
      `INSERT INTO problema
         (id, usuario_id, tipo_problema, status, latitude, longitude, cep,
          descricao_vlm, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        p.id,
        p.usuarioId,
        p.tipoProblema,
        p.status,
        p.latitude,
        p.longitude,
        p.cep,
        p.descricaoVlm,
        p.createdAt,
      ],
      conn,
    );
  }

  async addImage(i: NewImagem, conn?: Queryable): Promise<void> {
    await this.db.execute(
      `INSERT INTO imagem (id, problema_id, object_key, mime_type, tamanho_bytes, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        i.id,
        i.problemaId,
        i.objectKey,
        i.mimeType,
        i.tamanhoBytes,
        i.createdAt,
      ],
      conn,
    );
  }

  /** Trava a linha até o fim da transação para duas mudanças não se cruzarem. */
  async findStatusForUpdate(
    id: string,
    conn: Queryable,
  ): Promise<StatusProblema | null> {
    const row = await this.db.queryOne<{ status: StatusProblema }>(
      'SELECT status FROM problema WHERE id = ? FOR UPDATE',
      [id],
      conn,
    );
    return row?.status ?? null;
  }

  async exists(id: string): Promise<boolean> {
    const row = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM problema WHERE id = ? LIMIT 1',
      [id],
    );
    return row !== null;
  }

  async updateStatus(
    id: string,
    status: StatusProblema,
    conn?: Queryable,
  ): Promise<void> {
    await this.db.execute(
      'UPDATE problema SET status = ? WHERE id = ?',
      [status, id],
      conn,
    );
  }

  async addStatusHistory(h: NewStatusHistory, conn?: Queryable): Promise<void> {
    await this.db.execute(
      `INSERT INTO problema_status_historico
         (id, problema_id, status_anterior, status_novo, observacao,
          alterado_por, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        h.id,
        h.problemaId,
        h.statusAnterior,
        h.statusNovo,
        h.observacao,
        h.alteradoPor,
        h.createdAt,
      ],
      conn,
    );
  }

  findStatusHistory(problemaId: string): Promise<StatusHistoryRow[]> {
    return this.db.query<StatusHistoryRow>(
      `SELECT id, problema_id, status_anterior, status_novo, observacao,
              alterado_por, created_at
         FROM problema_status_historico
        WHERE problema_id = ?
        ORDER BY created_at, id`,
      [problemaId],
    );
  }
}
