import type { Keyword } from './keywords.repository';

export interface MatchResult {
  matched: boolean;
  /** `id_tipo_ocorr` com mais palavras casadas (só quando `matched`). */
  idTipoSugerido?: number;
  /** Palavras-chave (como estão no banco) que casaram com a legenda. */
  palavras: string[];
}

/** Minúsculas, sem acento, sem pontuação, espaços colapsados. */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Procura cada palavra-chave como palavra/expressão inteira na legenda
 * (aceita também o plural simples: "pothole" casa com "potholes").
 * O tipo sugerido é o que teve mais palavras casadas; em empate, vence o
 * que casou primeiro na ordem da lista de palavras-chave.
 */
export function matchCaption(
  caption: string,
  keywords: readonly Keyword[],
): MatchResult {
  const haystack = ` ${normalize(caption)} `;
  const counts = new Map<number, number>();
  const palavras: string[] = [];

  for (const kw of keywords) {
    const needle = normalize(kw.palavra);
    if (!needle) continue;

    const found = [needle, `${needle}s`, `${needle}es`].some((n) =>
      haystack.includes(` ${n} `),
    );
    if (!found) continue;

    palavras.push(kw.palavra);
    counts.set(kw.idTipoOcorr, (counts.get(kw.idTipoOcorr) ?? 0) + 1);
  }

  if (palavras.length === 0) return { matched: false, palavras };

  let idTipoSugerido: number | undefined;
  let best = 0;
  for (const [tipo, count] of counts) {
    // Map mantém a ordem de inserção, então `>` preserva o primeiro em empate.
    if (count > best) {
      best = count;
      idTipoSugerido = tipo;
    }
  }

  return { matched: true, idTipoSugerido, palavras };
}
