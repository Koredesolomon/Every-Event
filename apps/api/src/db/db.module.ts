import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { createDb, type Db, type Pool } from '@everyevent/db';

export const DB = Symbol('DB');
const POOL = Symbol('POOL');

const handle = {
  provide: 'DB_HANDLE',
  useFactory: () => {
    // On a hosted database APP_DATABASE_URL is a user that can change data but not tables.
    // DATABASE_URL (the owner) is what migrations use, and the fallback for local development.
    const url = process.env.APP_DATABASE_URL || process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL is not set');
    return createDb(url);
  },
};

@Global()
@Module({
  providers: [
    handle,
    { provide: DB, useFactory: (h: ReturnType<typeof createDb>): Db => h.db, inject: ['DB_HANDLE'] },
    { provide: POOL, useFactory: (h: ReturnType<typeof createDb>): Pool => h.pool, inject: ['DB_HANDLE'] },
  ],
  exports: [DB],
})
export class DbModule implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly pool: Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
