import { Injectable } from '@nestjs/common';
import { DatabaseService, Queryable } from '../database/database.service';

/**
 * A tabela `cep` é populada sob demanda: o app só envia o número, então os
 * detalhes (logradouro, bairro...) ficam nulos por enquanto.
 */
@Injectable()
export class CepRepository {
  constructor(private readonly db: DatabaseService) {}

  async ensureExists(cep: string, conn?: Queryable): Promise<void> {
    await this.db.execute(
      'INSERT IGNORE INTO cep (cep) VALUES (?)',
      [cep],
      conn,
    );
  }
}
