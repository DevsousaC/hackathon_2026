import { StatusOrdem } from '../common/enums/status.enum';
import { canTransition } from './status-transitions';

describe('canTransition', () => {
  it.each([
    [StatusOrdem.ABERTA, StatusOrdem.EM_ANDAMENTO],
    [StatusOrdem.ABERTA, StatusOrdem.CANCELADA],
    [StatusOrdem.EM_ANDAMENTO, StatusOrdem.CONCLUIDA],
    [StatusOrdem.EM_ANDAMENTO, StatusOrdem.CANCELADA],
  ])('%s → %s é permitido', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it.each([
    [StatusOrdem.ABERTA, StatusOrdem.CONCLUIDA],
    [StatusOrdem.ABERTA, StatusOrdem.ABERTA],
    [StatusOrdem.EM_ANDAMENTO, StatusOrdem.ABERTA],
    [StatusOrdem.CONCLUIDA, StatusOrdem.CANCELADA],
    [StatusOrdem.CANCELADA, StatusOrdem.ABERTA],
  ])('%s → %s é recusado', (from, to) => {
    expect(canTransition(from, to)).toBe(false);
  });
});
