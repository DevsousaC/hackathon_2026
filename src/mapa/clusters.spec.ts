import { construirClusters, PontoCluster } from './clusters';

// ~0,0001° ≈ 11 m. Grupos a ~1 km um do outro.
const ponto = (
  id: number,
  idUsuario: number,
  idTipoOcorr: number,
  latitude: number,
  longitude: number,
): PontoCluster => ({
  id,
  idUsuario,
  idTipoOcorr,
  tipo: `tipo ${idTipoOcorr}`,
  latitude,
  longitude,
});

// 6 buracos (tipo 2) relatados por 5 pessoas.
const buracos = [
  ponto(1, 101, 2, -23.605, -46.918),
  ponto(2, 102, 2, -23.6052, -46.9179),
  ponto(3, 103, 2, -23.6048, -46.9182),
  ponto(4, 104, 2, -23.6051, -46.9177),
  ponto(5, 105, 2, -23.6053, -46.9181),
  ponto(6, 101, 2, -23.60495, -46.91785),
];
// 4 relatos de lixo (tipo 3) da mesma pessoa.
const lixo = [
  ponto(7, 102, 3, -23.608, -46.923),
  ponto(8, 102, 3, -23.6081, -46.9231),
  ponto(9, 102, 3, -23.6079, -46.9229),
  ponto(10, 102, 3, -23.60805, -46.92285),
];
// Esquina com 4 tipos diferentes.
const esquina = [
  ponto(11, 103, 1, -23.601, -46.915),
  ponto(12, 104, 5, -23.6011, -46.9151),
  ponto(13, 105, 9, -23.60095, -46.9149),
  ponto(14, 101, 10, -23.60105, -46.9152),
];
const sozinho = ponto(15, 101, 4, -23.62, -46.95);

const todos = [...buracos, ...lixo, ...esquina, sozinho];

describe('construirClusters', () => {
  it('modo misto: agrupa tipos diferentes próximos e conta cada tipo', () => {
    const r = construirClusters(todos, 300, 3, 'misto');

    expect(r.clusters).toHaveLength(3);
    const c = r.clusters.find((x) => x.ocorrencias.includes(11))!;
    expect(c.idTipoOcorr).toBeNull();
    expect(c.quantidade).toBe(4);
    expect(c.porTipo.map((t) => t.idTipoOcorr).sort()).toEqual([1, 10, 5, 9]);
    expect(r.isolados.map((p) => p.id)).toEqual([15]);
  });

  it('modo misto: ordena por total de relatos', () => {
    const r = construirClusters(todos, 300, 3, 'misto');
    expect(r.clusters[0].quantidade).toBe(6);
    expect(r.clusters[0].prioridade).toBe(1);
  });

  it('modo tipo: nunca mistura tipos; a esquina vira isolados', () => {
    const r = construirClusters(todos, 300, 3, 'tipo');

    for (const c of r.clusters) {
      expect(c.porTipo).toHaveLength(1);
      expect(c.idTipoOcorr).toBe(c.porTipo[0].idTipoOcorr);
    }
    expect(r.clusters).toHaveLength(2);
    expect(r.isolados.map((p) => p.id)).toEqual([11, 12, 13, 14, 15]);
  });

  it('modo tipo: prioridade por pessoas diferentes, não por relatos', () => {
    const r = construirClusters(todos, 300, 3, 'tipo');

    expect(r.clusters[0]).toMatchObject({
      prioridade: 1,
      idTipoOcorr: 2,
      quantidade: 6,
      pessoas: 5,
    });
    expect(r.clusters[1]).toMatchObject({
      prioridade: 2,
      idTipoOcorr: 3,
      quantidade: 4,
      pessoas: 1,
    });
  });

  it('raio pequeno separa tudo', () => {
    const r = construirClusters(todos, 50, 10, 'misto');
    expect(r.clusters).toHaveLength(0);
    expect(r.isolados).toHaveLength(15);
  });

  it('raioMetros cobre o ponto mais distante do centro', () => {
    const r = construirClusters(buracos, 300, 3, 'misto');
    expect(r.clusters[0].raioMetros).toBeGreaterThan(0);
    expect(r.clusters[0].raioMetros).toBeLessThan(50);
  });
});
