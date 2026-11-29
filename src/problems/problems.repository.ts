import { Injectable } from '@nestjs/common';
import { StatusImagem, StatusOrdem } from '../common/enums/status.enum';
import { DatabaseService, Queryable } from '../database/database.service';

export interface NewImagem {
  /** Chave do objeto no MinIO (a coluna se chama `url`). */
  objectKey: string;
  status: StatusImagem;
  descricaoVlm: string;
}

export interface NewOcorrencia {
  idUsuario: number;
  idTipoOcorr: number;
  cep: string;
  latitude: number;
  longitude: number;
  idImagem: number;
  descricao: string | null;
  createdAt: Date;
}

/** `descricao_vlm` é VARCHAR(500). */
const MAX_DESCRICAO_VLM = 500;

@Injectable()
export class ProblemsRepository {
  constructor(private readonly db: DatabaseService) {}

  /** Devolve o `id_imagem` gerado. */
  async createImagem(i: NewImagem, conn?: Queryable): Promise<number> {
    const result = await this.db.execute(
      `INSERT INTO imagens (url, status_imagem, descricao_vlm) VALUES (?, ?, ?)`,
      [i.objectKey, i.status, i.descricaoVlm.slice(0, MAX_DESCRICAO_VLM)],
      conn,
    );
    return result.insertId;
  }

  /**
   * Devolve o `id_ocorrencia` gerado. O ponto é montado em WKT com
   * `axis-order=long-lat` para não depender da ordem padrão do SRID 4326
   * (que no MySQL é latitude-longitude).
   */
  async createOcorrencia(o: NewOcorrencia, conn?: Queryable): Promise<number> {
    const wkt = `POINT(${o.longitude} ${o.latitude})`;
    const result = await this.db.execute(
      `INSERT INTO ocorrencias
         (id_usuario, id_tipo_ocorr, cep, coordenadas, id_imagem, descricao, data_hora_criacao)
       VALUES (?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?, ?, ?)`,
      [
        o.idUsuario,
        o.idTipoOcorr,
        o.cep,
        wkt,
        o.idImagem,
        o.descricao,
        o.createdAt,
      ],
      conn,
    );
    return result.insertId;
  }

  /** Abre a ordem de serviço (1:1 com a ocorrência). Devolve o id gerado. */
  async createOrdemServico(
    idOcorrencia: number,
    createdAt: Date,
    conn?: Queryable,
  ): Promise<number> {
    const result = await this.db.execute(
      `INSERT INTO ordem_servico (id_ocorrencia, status_ordem, data_hora_criacao)
       VALUES (?, ?, ?)`,
      [idOcorrencia, StatusOrdem.ABERTA, createdAt],
      conn,
    );
    return result.insertId;
  }
}
