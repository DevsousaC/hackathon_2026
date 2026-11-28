import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type {
  Pool,
  PoolConnection,
  ResultSetHeader,
  RowDataPacket,
} from 'mysql2/promise';
import { MYSQL_POOL } from './database.constants';

/** Pool ou conexão de uma transação: os repositories aceitam os dois. */
export type Queryable = Pool | PoolConnection;

type Params = readonly unknown[];

/**
 * Acesso ao MySQL sem ORM. Sempre use placeholders `?`; nunca concatene
 * valores na string SQL.
 */
@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(@Inject(MYSQL_POOL) private readonly pool: Pool) {}

  /** SELECT: devolve as linhas tipadas. */
  async query<T>(
    sql: string,
    params: Params = [],
    db: Queryable = this.pool,
  ): Promise<T[]> {
    const [rows] = await db.query<RowDataPacket[]>(sql, params as unknown[]);
    return rows as T[];
  }

  /** SELECT que espera no máximo uma linha. */
  async queryOne<T>(
    sql: string,
    params: Params = [],
    db: Queryable = this.pool,
  ): Promise<T | null> {
    const rows = await this.query<T>(sql, params, db);
    return rows[0] ?? null;
  }

  /** INSERT/UPDATE/DELETE: devolve o ResultSetHeader (affectedRows, insertId...). */
  async execute(
    sql: string,
    params: Params = [],
    db: Queryable = this.pool,
  ): Promise<ResultSetHeader> {
    const [result] = await db.execute<ResultSetHeader>(sql, params as never);
    return result;
  }

  /**
   * Roda `fn` dentro de uma transação. Faz commit se `fn` resolver e
   * rollback se lançar; a conexão sempre volta para o pool.
   */
  async transaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      try {
        await conn.rollback();
      } catch (rollbackErr) {
        this.logger.error('Falha no rollback', rollbackErr as Error);
      }
      throw err;
    } finally {
      conn.release();
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
