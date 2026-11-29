import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Keyword, KeywordsRepository } from './keywords.repository';
import { matchCaption, MatchResult } from './problem-matcher';

/**
 * Compara a legenda da VLM com a tabela `palavra_chave`. A lista é pequena,
 * então fica em memória; chame `reload()` se a tabela mudar.
 */
@Injectable()
export class ProblemMatcherService implements OnModuleInit {
  private readonly logger = new Logger(ProblemMatcherService.name);
  private keywords: Keyword[] | null = null;

  constructor(private readonly repo: KeywordsRepository) {}

  async onModuleInit() {
    try {
      await this.reload();
    } catch (err) {
      // Não derruba a aplicação: tenta de novo na primeira ocorrência.
      this.logger.warn(
        `Não foi possível carregar palavras-chave: ${(err as Error).message}`,
      );
    }
  }

  async reload(): Promise<void> {
    this.keywords = await this.repo.findAll();
    this.logger.log(`${this.keywords.length} palavras-chave carregadas`);
    if (this.keywords.length === 0) {
      this.logger.warn(
        'Tabela palavras_chave vazia: todas as ocorrências serão rejeitadas',
      );
    }
  }

  async match(caption: string): Promise<MatchResult> {
    if (!this.keywords) await this.reload();
    return matchCaption(caption, this.keywords ?? []);
  }
}
