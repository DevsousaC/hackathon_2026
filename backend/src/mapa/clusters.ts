import { dbscan, NOISE, projectToPlane } from './dbscan';
import type { ModoCluster } from './dto/mapa-query.dto';
import type {
  ClusterDto,
  ClustersResponseDto,
  ContagemTipoDto,
  IsoladoDto,
} from './dto/mapa-response.dto';

export interface PontoCluster {
  id: number;
  idUsuario: number;
  idTipoOcorr: number;
  tipo: string | null;
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_M = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

function distanciaMetros(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const x =
    toRad(b.longitude - a.longitude) *
    Math.cos(toRad((a.latitude + b.latitude) / 2));
  const y = toRad(b.latitude - a.latitude);
  return Math.sqrt(x * x + y * y) * EARTH_RADIUS_M;
}

function contarPorTipo(pontos: readonly PontoCluster[]): ContagemTipoDto[] {
  const porTipo = new Map<
    number,
    { tipo: string | null; quantidade: number; pessoas: Set<number> }
  >();
  for (const p of pontos) {
    const c = porTipo.get(p.idTipoOcorr) ?? {
      tipo: p.tipo,
      quantidade: 0,
      pessoas: new Set<number>(),
    };
    c.quantidade++;
    c.pessoas.add(p.idUsuario);
    porTipo.set(p.idTipoOcorr, c);
  }
  return [...porTipo.entries()]
    .map(([idTipoOcorr, c]) => ({
      idTipoOcorr,
      tipo: c.tipo,
      quantidade: c.quantidade,
      pessoas: c.pessoas.size,
    }))
    .sort((a, b) => b.quantidade - a.quantidade || b.pessoas - a.pessoas);
}

function montarCluster(
  pontos: PontoCluster[],
  modo: ModoCluster,
): Omit<ClusterDto, 'prioridade'> {
  const centro = {
    latitude: pontos.reduce((s, p) => s + p.latitude, 0) / pontos.length,
    longitude: pontos.reduce((s, p) => s + p.longitude, 0) / pontos.length,
  };
  const raioMetros = Math.max(...pontos.map((p) => distanciaMetros(centro, p)));
  return {
    idTipoOcorr: modo === 'tipo' ? pontos[0].idTipoOcorr : null,
    tipo: modo === 'tipo' ? pontos[0].tipo : null,
    centro,
    raioMetros: Math.round(raioMetros),
    quantidade: pontos.length,
    pessoas: new Set(pontos.map((p) => p.idUsuario)).size,
    porTipo: contarPorTipo(pontos),
    ocorrencias: pontos.map((p) => p.id),
  };
}

/** DBSCAN num grupo de pontos: devolve os grupos e os isolados. */
function agrupar(
  pontos: PontoCluster[],
  raio: number,
  minimo: number,
): { grupos: PontoCluster[][]; isolados: PontoCluster[] } {
  const labels = dbscan(projectToPlane(pontos), raio, minimo);
  const grupos = new Map<number, PontoCluster[]>();
  const isolados: PontoCluster[] = [];
  labels.forEach((label, i) => {
    if (label === NOISE) {
      isolados.push(pontos[i]);
      return;
    }
    const g = grupos.get(label) ?? [];
    g.push(pontos[i]);
    grupos.set(label, g);
  });
  return { grupos: [...grupos.values()], isolados };
}

/**
 * Modo misto: todos os pontos juntos, para achar locais com vários problemas
 * diferentes; ordena por total de relatos.
 * Modo tipo: só pontos do mesmo tipo se agrupam; a prioridade é o número de
 * pessoas diferentes (uma pessoa reenviando não infla), empate por relatos.
 */
export function construirClusters(
  pontos: readonly PontoCluster[],
  raio: number,
  minimo: number,
  modo: ModoCluster,
): ClustersResponseDto {
  const conjuntos: PontoCluster[][] = [];
  if (modo === 'tipo') {
    const porTipo = new Map<number, PontoCluster[]>();
    for (const p of pontos) {
      porTipo.set(p.idTipoOcorr, [...(porTipo.get(p.idTipoOcorr) ?? []), p]);
    }
    conjuntos.push(...porTipo.values());
  } else {
    conjuntos.push([...pontos]);
  }

  const clusters: Omit<ClusterDto, 'prioridade'>[] = [];
  const isolados: IsoladoDto[] = [];
  for (const conjunto of conjuntos) {
    const r = agrupar(conjunto, raio, minimo);
    clusters.push(...r.grupos.map((g) => montarCluster(g, modo)));
    isolados.push(
      ...r.isolados.map((p) => ({
        id: p.id,
        latitude: p.latitude,
        longitude: p.longitude,
        idTipoOcorr: p.idTipoOcorr,
      })),
    );
  }

  clusters.sort((a, b) =>
    modo === 'tipo'
      ? b.pessoas - a.pessoas || b.quantidade - a.quantidade
      : b.quantidade - a.quantidade || b.pessoas - a.pessoas,
  );

  return {
    modo,
    raio,
    minimo,
    clusters: clusters.map((c, i) => ({ prioridade: i + 1, ...c })),
    isolados: isolados.sort((a, b) => a.id - b.id),
  };
}
