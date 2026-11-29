import { Injectable } from '@nestjs/common';
import { DatabaseService, Queryable } from '../database/database.service';

/**
 * `ocorrencias.cep` tem FK para `localidades`. O app só envia o número do
 * CEP, então a localidade é criada sob demanda com os demais campos nulos.
 */
@Injectable()
export class LocalidadesRepository {
  constructor(private readonly db: DatabaseService) {}

  async ensureExists(cep: string, conn?: Queryable): Promise<void> {
    await this.db.execute(
      'INSERT IGNORE INTO localidades (cep) VALUES (?)',
      [cep],
      conn,
    );
  }
}
