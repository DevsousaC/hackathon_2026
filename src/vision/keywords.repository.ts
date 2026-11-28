import { Injectable } from '@nestjs/common';
import { TipoProblema } from '../common/enums/tipo-problema.enum';
import { DatabaseService } from '../database/database.service';

export interface Keyword {
  palavra: string;
  tipoProblema: TipoProblema;
}

@Injectable()
export class KeywordsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<Keyword[]> {
    const rows = await this.db.query<{
      palavra: string;
      tipo_problema: TipoProblema;
    }>('SELECT palavra, tipo_problema FROM palavra_chave ORDER BY id');
    return rows.map((r) => ({
      palavra: r.palavra,
      tipoProblema: r.tipo_problema,
    }));
  }
}
