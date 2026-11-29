import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageService } from '../storage/storage.service';
import { construirClusters } from './clusters';
import {
  AreaQueryDto,
  BairrosQueryDto,
  ClustersQueryDto,
} from './dto/mapa-query.dto';
import {
  BairroDto,
  ClustersResponseDto,
  PontoDto,
} from './dto/mapa-response.dto';
import { Area, MapaRepository } from './mapa.repository';

/** Maior lado da área visível, em graus (~55 km). */
const MAX_SPAN_GRAUS = 0.5;

function validarArea(q: {
  minLat: number;
  minLng: number;
  maxLat: number;
  maxLng: number;
}): Area {
  if (q.minLat >= q.maxLat || q.minLng >= q.maxLng) {
    throw new BadRequestException(
      'Área inválida: minLat/minLng devem ser menores que maxLat/maxLng',
    );
  }
  if (
    q.maxLat - q.minLat > MAX_SPAN_GRAUS ||
    q.maxLng - q.minLng > MAX_SPAN_GRAUS
  ) {
    throw new BadRequestException(
      `Área grande demais (máx. ${MAX_SPAN_GRAUS}° por lado): aproxime o mapa`,
    );
  }
  return {
    minLat: q.minLat,
    minLng: q.minLng,
    maxLat: q.maxLat,
    maxLng: q.maxLng,
  };
}

@Injectable()
export class MapaService {
  constructor(
    private readonly repo: MapaRepository,
    private readonly storage: StorageService,
  ) {}

  async pontos(q: AreaQueryDto): Promise<PontoDto[]> {
    const rows = await this.repo.findPontos({
      area: validarArea(q),
      idTipoOcorr: q.idTipoOcorr,
    });
    return Promise.all(
      rows.map(async (r) => ({
        id: r.id_ocorrencia,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
        idTipoOcorr: r.id_tipo_ocorr,
        tipo: r.descricao_tipo,
        statusOrdem: r.status_ordem,
        bairro: r.bairro,
        imagemUrl: r.url ? await this.storage.getUrl(r.url) : null,
      })),
    );
  }

  async clusters(q: ClustersQueryDto): Promise<ClustersResponseDto> {
    const rows = await this.repo.findPontos({
      area: validarArea(q),
      idTipoOcorr: q.idTipoOcorr,
    });
    return construirClusters(
      rows.map((r) => ({
        id: r.id_ocorrencia,
        idUsuario: r.id_usuario,
        idTipoOcorr: r.id_tipo_ocorr,
        tipo: r.descricao_tipo,
        latitude: Number(r.latitude),
        longitude: Number(r.longitude),
      })),
      q.raio,
      q.minimo,
      q.modo,
    );
  }

  async bairros(q: BairrosQueryDto): Promise<BairroDto[]> {
    const limites = [q.minLat, q.minLng, q.maxLat, q.maxLng];
    const informados = limites.filter((v) => v !== undefined).length;
    if (informados !== 0 && informados !== 4) {
      throw new BadRequestException(
        'Informe os quatro limites da área (minLat, minLng, maxLat, maxLng) ou nenhum',
      );
    }
    const filtro = {
      area:
        informados === 4
          ? validarArea(q as Required<BairrosQueryDto>)
          : undefined,
      idTipoOcorr: q.idTipoOcorr,
    };

    const [bairros, porTipo] = await Promise.all([
      this.repo.findBairros(filtro),
      this.repo.findBairrosPorTipo(filtro),
    ]);

    const chave = (b: {
      bairro: string | null;
      cidade: string | null;
      UF: string | null;
    }) => `${b.bairro}|${b.cidade}|${b.UF}`;

    return bairros.map((b) => ({
      bairro: b.bairro,
      cidade: b.cidade,
      uf: b.UF,
      centro: { latitude: Number(b.latitude), longitude: Number(b.longitude) },
      quantidade: Number(b.quantidade),
      pessoas: Number(b.pessoas),
      porTipo: porTipo
        .filter((t) => chave(t) === chave(b))
        .map((t) => ({
          idTipoOcorr: t.id_tipo_ocorr,
          tipo: t.descricao_tipo,
          quantidade: Number(t.quantidade),
          pessoas: Number(t.pessoas),
        })),
    }));
  }
}
