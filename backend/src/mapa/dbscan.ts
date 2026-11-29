/** Raio médio da Terra em metros. */
const EARTH_RADIUS_M = 6_371_000;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface PlanePoint {
  x: number;
  y: number;
}

/**
 * Projeta as coordenadas num plano cartesiano em metros (equiretangular em
 * torno da latitude média). Para áreas de alguns quilômetros o erro é
 * desprezível, e a distância vira a distância euclidiana do plano.
 */
export function projectToPlane(points: readonly GeoPoint[]): PlanePoint[] {
  if (points.length === 0) return [];
  const lat0 = points.reduce((s, p) => s + p.latitude, 0) / points.length;
  const lng0 = points.reduce((s, p) => s + p.longitude, 0) / points.length;
  const cosLat0 = Math.cos(toRad(lat0));
  return points.map((p) => ({
    x: EARTH_RADIUS_M * toRad(p.longitude - lng0) * cosLat0,
    y: EARTH_RADIUS_M * toRad(p.latitude - lat0),
  }));
}

export const NOISE = -1;

/**
 * DBSCAN: cada ponto estende um círculo de raio `eps` (metros) e conta os
 * vizinhos dentro dele (incluindo ele mesmo). Com pelo menos `minPts`, o
 * ponto é núcleo e puxa os vizinhos para o mesmo grupo; pontos que não
 * alcançam nenhum núcleo ficam isolados (`NOISE`).
 *
 * Devolve, para cada ponto, o índice do grupo (0, 1, 2…) ou `NOISE`.
 * O(n²): suficiente para a área visível de um mapa no hackathon.
 */
export function dbscan(
  points: readonly PlanePoint[],
  eps: number,
  minPts: number,
): number[] {
  const n = points.length;
  const labels = new Array<number>(n).fill(Number.NaN);
  const eps2 = eps * eps;

  const neighbors = (i: number): number[] => {
    const out: number[] = [];
    const p = points[i];
    for (let j = 0; j < n; j++) {
      const dx = points[j].x - p.x;
      const dy = points[j].y - p.y;
      if (dx * dx + dy * dy <= eps2) out.push(j);
    }
    return out;
  };

  let cluster = 0;
  for (let i = 0; i < n; i++) {
    if (!Number.isNaN(labels[i])) continue;
    const seeds = neighbors(i);
    if (seeds.length < minPts) {
      labels[i] = NOISE;
      continue;
    }

    labels[i] = cluster;
    const queue = seeds.filter((j) => j !== i);
    while (queue.length > 0) {
      const j = queue.shift()!;
      if (labels[j] === NOISE) labels[j] = cluster; // borda
      if (!Number.isNaN(labels[j])) continue;
      labels[j] = cluster;
      const jn = neighbors(j);
      if (jn.length >= minPts) queue.push(...jn);
    }
    cluster++;
  }
  return labels;
}
