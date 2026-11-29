import { StatusOrdem } from '../common/enums/status.enum';

/**
 * Fluxo da ordem de serviço: aberta → em_andamento → concluida; cancelada a
 * partir de qualquer status não final. concluida e cancelada são finais.
 */
export const STATUS_TRANSITIONS: Record<StatusOrdem, readonly StatusOrdem[]> = {
  [StatusOrdem.ABERTA]: [StatusOrdem.EM_ANDAMENTO, StatusOrdem.CANCELADA],
  [StatusOrdem.EM_ANDAMENTO]: [StatusOrdem.CONCLUIDA, StatusOrdem.CANCELADA],
  [StatusOrdem.CONCLUIDA]: [],
  [StatusOrdem.CANCELADA]: [],
};

export function canTransition(from: StatusOrdem, to: StatusOrdem): boolean {
  return STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
