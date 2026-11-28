import { TipoProblema } from '../common/enums/tipo-problema.enum';
import type { Keyword } from './keywords.repository';
import { matchCaption, normalize } from './problem-matcher';

const keywords: Keyword[] = [
  { palavra: 'pothole', tipoProblema: TipoProblema.BURACO },
  { palavra: 'hole', tipoProblema: TipoProblema.BURACO },
  { palavra: 'damaged road', tipoProblema: TipoProblema.BURACO },
  { palavra: 'fallen branch', tipoProblema: TipoProblema.PODA_ARVORE },
  { palavra: 'sewage', tipoProblema: TipoProblema.ESGOTO_CEU_ABERTO },
  { palavra: 'debris', tipoProblema: TipoProblema.ENTULHO },
  { palavra: 'pile of trash', tipoProblema: TipoProblema.ENTULHO },
];

describe('normalize', () => {
  it('remove acentos, pontuação e caixa', () => {
    expect(normalize('  Buraco, na RUA!  Esgoto... ')).toBe(
      'buraco na rua esgoto',
    );
  });
});

describe('matchCaption', () => {
  it('casa uma palavra e sugere o tipo', () => {
    const r = matchCaption(
      'A large pothole in the middle of the street.',
      keywords,
    );
    expect(r).toEqual({
      matched: true,
      tipoSugerido: TipoProblema.BURACO,
      palavras: ['pothole'],
    });
  });

  it('não casa quando nenhuma palavra aparece', () => {
    const r = matchCaption('A cat sleeping on a sofa.', keywords);
    expect(r).toEqual({ matched: false, palavras: [] });
    expect(r.tipoSugerido).toBeUndefined();
  });

  it('não casa substring dentro de outra palavra', () => {
    // "hole" não pode casar com "wholesale"
    expect(matchCaption('A wholesale store front.', keywords).matched).toBe(
      false,
    );
  });

  it('casa o plural simples', () => {
    const r = matchCaption('Several potholes on a road.', keywords);
    expect(r.palavras).toEqual(['pothole']);
  });

  it('casa expressão com mais de uma palavra', () => {
    const r = matchCaption('A pile of trash next to a wall.', keywords);
    expect(r.tipoSugerido).toBe(TipoProblema.ENTULHO);
    expect(r.palavras).toEqual(['pile of trash']);
  });

  it('expressão só casa com as palavras em sequência', () => {
    expect(
      matchCaption('A pile of leaves and some trash.', keywords).matched,
    ).toBe(false);
  });

  it('sugere o tipo com mais palavras casadas', () => {
    const r = matchCaption(
      'A damaged road with a pothole and some debris.',
      keywords,
    );
    expect(r.tipoSugerido).toBe(TipoProblema.BURACO);
    expect(r.palavras).toEqual(['pothole', 'damaged road', 'debris']);
  });

  it('em empate, vence o primeiro tipo na ordem das palavras-chave', () => {
    const r = matchCaption(
      'Debris and a fallen branch on the sidewalk.',
      keywords,
    );
    expect(r.tipoSugerido).toBe(TipoProblema.PODA_ARVORE);
  });
});
