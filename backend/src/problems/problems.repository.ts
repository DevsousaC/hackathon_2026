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
}
