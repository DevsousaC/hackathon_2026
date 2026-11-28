import { StatusProblema } from '../common/enums/tipo-problema.enum';

/** Para onde cada status pode ir. RESOLVIDO e REJEITADO são finais. */
export const STATUS_TRANSITIONS: Readonly<
  Record<StatusProblema, readonly StatusProblema[]>
> = {
  [StatusProblema.PENDENTE]: [],
  [StatusProblema.APROVADO]: [
    StatusProblema.EM_ANALISE,
    StatusProblema.REJEITADO,
  ],
  [StatusProblema.EM_ANALISE]: [
    StatusProblema.EM_ANDAMENTO,
    StatusProblema.REJEITADO,
  ],
  [StatusProblema.EM_ANDAMENTO]: [StatusProblema.RESOLVIDO],
  [StatusProblema.RESOLVIDO]: [],
  [StatusProblema.REJEITADO]: [],
};

export function canTransition(
  from: StatusProblema,
  to: StatusProblema,
): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}
