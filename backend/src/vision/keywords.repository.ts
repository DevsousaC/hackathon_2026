import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface Keyword {
  palavra: string;
  idTipoOcorr: number;
}

@Injectable()
export class KeywordsRepository {
  constructor(private readonly db: DatabaseService) {}

  async findAll(): Promise<Keyword[]> {
    const rows = await this.db.query<{
      palavra: string;
      id_tipo_ocorr: number;
    }>('SELECT palavra, id_tipo_ocorr FROM palavras_chave ORDER BY id_palavra');
    return rows.map((r) => ({
      palavra: r.palavra,
      idTipoOcorr: r.id_tipo_ocorr,
    }));
  }
}
