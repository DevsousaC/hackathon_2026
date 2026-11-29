/** `imagens.status_imagem` (CHECK no banco). */
export enum StatusImagem {
  PENDENTE = 'pendente',
  APROVADA = 'aprovada',
  REJEITADA = 'rejeitada',
}

/** `ordem_servico.status_ordem` (CHECK no banco). */
export enum StatusOrdem {
  ABERTA = 'aberta',
  EM_ANDAMENTO = 'em_andamento',
  CONCLUIDA = 'concluida',
  CANCELADA = 'cancelada',
}

/** `usuarios.sexo` é CHAR(1). */
export enum Sexo {
  M = 'M',
  F = 'F',
  OUTRO = 'O',
}

/** `usuarios.papel`. Todo cadastro nasce CIDADAO. */
export enum Papel {
  CIDADAO = 'CIDADAO',
  GESTOR = 'GESTOR',
}
