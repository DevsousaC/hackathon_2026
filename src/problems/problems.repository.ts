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

export interface NewHistorico {
  idOrdemServico: number;
  statusAnterior: StatusOrdem | null;
  statusNovo: StatusOrdem;
  idUsuario: number | null;
  observacao: string | null;
  dataHora: Date;
}

export interface HistoricoRow {
  id_historico: number;
  id_ordem_servico: number;
  status_anterior: StatusOrdem | null;
  status_novo: StatusOrdem;
  id_usuario: number | null;
  observacao: string | null;
  data_hora: Date;
}

export interface OcorrenciaDetalheRow {
  id_ocorrencia: number;
  id_usuario: number;
  id_tipo_ocorr: number;
  descricao_tipo: string | null;
  nome_departamento: string;
  cep: string;
  latitude: number;
  longitude: number;
  descricao: string | null;
  data_hora_criacao: Date;
  url: string | null;
  status_imagem: StatusImagem;
  descricao_vlm: string | null;
  logradouro: string | null;
  bairro: string | null;
  cidade: string | null;
  UF: string | null;
  id_ordem_servico: number | null;
  status_ordem: StatusOrdem | null;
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

  /** Devolve o `id_historico` gerado. */
  async addHistorico(h: NewHistorico, conn?: Queryable): Promise<number> {
    const result = await this.db.execute(
      `INSERT INTO ordem_servico_historico
         (id_ordem_servico, status_anterior, status_novo, id_usuario, observacao, data_hora)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        h.idOrdemServico,
        h.statusAnterior,
        h.statusNovo,
        h.idUsuario,
        h.observacao,
        h.dataHora,
      ],
      conn,
    );
    return result.insertId;
  }

  async exists(idOcorrencia: number, conn?: Queryable): Promise<boolean> {
    const row = await this.db.queryOne<{ id_ocorrencia: number }>(
      'SELECT id_ocorrencia FROM ocorrencias WHERE id_ocorrencia = ? LIMIT 1',
      [idOcorrencia],
      conn,
    );
    return row !== null;
  }

  findDetail(idOcorrencia: number): Promise<OcorrenciaDetalheRow | null> {
    return this.db.queryOne<OcorrenciaDetalheRow>(
      `SELECT o.id_ocorrencia, o.id_usuario, o.id_tipo_ocorr, t.descricao_tipo,
              d.nome_departamento, o.cep,
              ST_Latitude(o.coordenadas) AS latitude,
              ST_Longitude(o.coordenadas) AS longitude,
              o.descricao, o.data_hora_criacao,
              i.url, i.status_imagem, i.descricao_vlm,
              l.logradouro, l.bairro, l.cidade, l.UF,
              os.id_ordem_servico, os.status_ordem
         FROM ocorrencias o
         JOIN tipos_ocorrencias t ON t.id_tipo_ocorr = o.id_tipo_ocorr
         JOIN departamentos d     ON d.id_departamento = t.id_departamento
         JOIN imagens i           ON i.id_imagem = o.id_imagem
         LEFT JOIN localidades l  ON l.cep = o.cep
         LEFT JOIN ordem_servico os ON os.id_ocorrencia = o.id_ocorrencia
        WHERE o.id_ocorrencia = ?
        LIMIT 1`,
      [idOcorrencia],
    );
  }

  /** Trava a OS da ocorrência até o fim da transação. */
  findOrdemForUpdate(
    idOcorrencia: number,
    conn: Queryable,
  ): Promise<{ id_ordem_servico: number; status_ordem: StatusOrdem } | null> {
    return this.db.queryOne(
      `SELECT id_ordem_servico, status_ordem
         FROM ordem_servico
        WHERE id_ocorrencia = ?
        FOR UPDATE`,
      [idOcorrencia],
      conn,
    );
  }

  async updateOrdemStatus(
    idOrdemServico: number,
    status: StatusOrdem,
    conn: Queryable,
  ): Promise<void> {
    await this.db.execute(
      'UPDATE ordem_servico SET status_ordem = ? WHERE id_ordem_servico = ?',
      [status, idOrdemServico],
      conn,
    );
  }

  findHistorico(idOcorrencia: number): Promise<HistoricoRow[]> {
    return this.db.query<HistoricoRow>(
      `SELECT h.id_historico, h.id_ordem_servico, h.status_anterior, h.status_novo,
              h.id_usuario, h.observacao, h.data_hora
         FROM ordem_servico_historico h
         JOIN ordem_servico os ON os.id_ordem_servico = h.id_ordem_servico
        WHERE os.id_ocorrencia = ?
        ORDER BY h.data_hora, h.id_historico`,
      [idOcorrencia],
    );
  }
}
