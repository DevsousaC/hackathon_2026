import { StatusProblema as S } from '../common/enums/tipo-problema.enum';
import { canTransition } from './status-transitions';

describe('canTransition', () => {
  it.each([
    [S.APROVADO, S.EM_ANALISE],
    [S.APROVADO, S.REJEITADO],
    [S.EM_ANALISE, S.EM_ANDAMENTO],
    [S.EM_ANALISE, S.REJEITADO],
    [S.EM_ANDAMENTO, S.RESOLVIDO],
  ])('permite %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    [S.APROVADO, S.APROVADO],
    [S.APROVADO, S.RESOLVIDO],
    [S.EM_ANDAMENTO, S.REJEITADO],
    [S.RESOLVIDO, S.EM_ANALISE],
    [S.REJEITADO, S.APROVADO],
  ])('recusa %s → %s', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });
});
