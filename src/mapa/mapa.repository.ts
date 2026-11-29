import { Injectable } from '@nestjs/common';
import { StatusOrdem } from '../common/enums/status.enum';
import { DatabaseService } from '../database/database.service';

export interface Area {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}

export interface Filtro {
  area?: Area;
  idTipoOcorr?: number;
}

export interface PontoRow {
  id_ocorrencia: number;
  id_usuario: number;
  id_tipo_ocorr: number;
  descricao_tipo: string | null;
  latitude: number;
  longitude: number;
  status_ordem: StatusOrdem | null;
  bairro: string | null;
  url: string | null;
}

export interface BairroTipoRow {
  bairro: string | null;
  cidade: string | null;
  UF: string | null;
  id_tipo_ocorr: number;
  descricao_tipo: string | null;
  quantidade: number;
  pessoas: number;
}

export interface BairroRow {
  bairro: string | null;
  cidade: string | null;
  UF: string | null;
  quantidade: number;
  pessoas: number;
  latitude: number;
  longitude: number;
}

/** Teto de pontos por consulta: mantém o DBSCAN (O(n²)) rápido. */
export const MAX_PONTOS = 5000;

const polygon = (a: Area) =>
  `POLYGON((${a.minLng} ${a.minLat}, ${a.maxLng} ${a.minLat}, ${a.maxLng} ${a.maxLat}, ${a.minLng} ${a.maxLat}, ${a.minLng} ${a.minLat}))`;

/** Só ocorrências com imagem aprovada aparecem no mapa. */
function where(f: Filtro): { sql: string; params: unknown[] } {
  const parts = [`i.status_imagem = 'aprovada'`];
  const params: unknown[] = [];
  if (f.area) {
    parts.push(
      `MBRContains(ST_GeomFromText(?, 4326, 'axis-order=long-lat'), o.coordenadas)`,
    );
    params.push(polygon(f.area));
  }
  if (f.idTipoOcorr) {
    parts.push('o.id_tipo_ocorr = ?');
    params.push(f.idTipoOcorr);
  }
  return { sql: `WHERE ${parts.join(' AND ')}`, params };
}

@Injectable()
export class MapaRepository {
  constructor(private readonly db: DatabaseService) {}

  findPontos(f: Filtro): Promise<PontoRow[]> {
    const w = where(f);
    return this.db.query<PontoRow>(
      `SELECT o.id_ocorrencia, o.id_usuario, o.id_tipo_ocorr, t.descricao_tipo,
              ST_Latitude(o.coordenadas) AS latitude,
              ST_Longitude(o.coordenadas) AS longitude,
              os.status_ordem, l.bairro, i.url
         FROM ocorrencias o
         JOIN imagens i             ON i.id_imagem = o.id_imagem
         JOIN tipos_ocorrencias t   ON t.id_tipo_ocorr = o.id_tipo_ocorr
         LEFT JOIN ordem_servico os ON os.id_ocorrencia = o.id_ocorrencia
         LEFT JOIN localidades l    ON l.cep = o.cep
         ${w.sql}
        ORDER BY o.id_ocorrencia
        LIMIT ${MAX_PONTOS}`,
      w.params,
    );
  }

  findBairrosPorTipo(f: Filtro): Promise<BairroTipoRow[]> {
    const w = where(f);
    return this.db.query<BairroTipoRow>(
      `SELECT l.bairro, l.cidade, l.UF, o.id_tipo_ocorr, t.descricao_tipo,
              COUNT(*) AS quantidade, COUNT(DISTINCT o.id_usuario) AS pessoas
         FROM ocorrencias o
         JOIN imagens i           ON i.id_imagem = o.id_imagem
         JOIN tipos_ocorrencias t ON t.id_tipo_ocorr = o.id_tipo_ocorr
         LEFT JOIN localidades l  ON l.cep = o.cep
         ${w.sql}
        GROUP BY l.bairro, l.cidade, l.UF, o.id_tipo_ocorr, t.descricao_tipo
        ORDER BY quantidade DESC, pessoas DESC`,
      w.params,
    );
  }

  findBairros(f: Filtro): Promise<BairroRow[]> {
    const w = where(f);
    return this.db.query<BairroRow>(
      `SELECT l.bairro, l.cidade, l.UF,
              COUNT(*) AS quantidade, COUNT(DISTINCT o.id_usuario) AS pessoas,
              AVG(ST_Latitude(o.coordenadas)) AS latitude,
              AVG(ST_Longitude(o.coordenadas)) AS longitude
         FROM ocorrencias o
         JOIN imagens i          ON i.id_imagem = o.id_imagem
         LEFT JOIN localidades l ON l.cep = o.cep
         ${w.sql}
        GROUP BY l.bairro, l.cidade, l.UF
        ORDER BY quantidade DESC, pessoas DESC`,
      w.params,
    );
  }
}
