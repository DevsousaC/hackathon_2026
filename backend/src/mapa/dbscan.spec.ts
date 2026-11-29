import { dbscan, NOISE, projectToPlane } from './dbscan';

describe('projectToPlane', () => {
  it('converte ~0,001° de latitude em ~111 m', () => {
    const [a, b] = projectToPlane([
      { latitude: -23.6, longitude: -46.9 },
      { latitude: -23.601, longitude: -46.9 },
    ]);
    expect(Math.abs(a.y - b.y)).toBeCloseTo(111.2, 0);
    expect(Math.abs(a.x - b.x)).toBeCloseTo(0, 5);
  });

  it('encolhe a longitude pelo cosseno da latitude', () => {
    const [a, b] = projectToPlane([
      { latitude: -23.6, longitude: -46.9 },
      { latitude: -23.6, longitude: -46.901 },
    ]);
    expect(Math.abs(a.x - b.x)).toBeCloseTo(
      111.2 * Math.cos((23.6 * Math.PI) / 180),
      0,
    );
  });
});

describe('dbscan', () => {
  const grupoA = [
    { x: 0, y: 0 },
    { x: 50, y: 0 },
    { x: 0, y: 50 },
    { x: 40, y: 40 },
  ];
  const grupoB = [
    { x: 1000, y: 1000 },
    { x: 1060, y: 1000 },
    { x: 1000, y: 1060 },
  ];
  const isolado = { x: 5000, y: 5000 };

  it('separa grupos distantes e marca o ponto sozinho como isolado', () => {
    const labels = dbscan([...grupoA, ...grupoB, isolado], 100, 3);
    expect(new Set(labels.slice(0, 4)).size).toBe(1);
    expect(new Set(labels.slice(4, 7)).size).toBe(1);
    expect(labels[0]).not.toBe(labels[4]);
    expect(labels[7]).toBe(NOISE);
  });

  it('com mínimo maior que o grupo, ninguém se agrupa', () => {
    const labels = dbscan(grupoB, 100, 4);
    expect(labels).toEqual([NOISE, NOISE, NOISE]);
  });

  it('raio maior junta grupos próximos', () => {
    const labels = dbscan([...grupoA, ...grupoB], 2000, 3);
    expect(new Set(labels).size).toBe(1);
  });

  it('encadeia vizinhos: pontos em fila a 80 m formam um grupo só', () => {
    const fila = Array.from({ length: 6 }, (_, i) => ({ x: i * 80, y: 0 }));
    const labels = dbscan(fila, 100, 2);
    expect(new Set(labels)).toEqual(new Set([0]));
  });

  it('lista vazia', () => {
    expect(dbscan([], 100, 3)).toEqual([]);
  });
});
