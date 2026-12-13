import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

// Prevent multiple pools during Next.js HMR in dev
const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

// Detect if we're using PgBouncer transaction mode (Supabase port 6543)
const dbUrl = process.env.DATABASE_URL!;
const isTransactionMode = dbUrl.includes(":6543");

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: dbUrl,
    // One connection per server instance, in both modes. In session mode the Supabase pooler
    // only has 15 slots for the whole site: at three per instance, a handful of instances
    // running at once (a busy moment, or simply every visit being tracked) used them all and
    // the next request was refused with "max clients reached in session mode". Queries of
    // one page now share a connection and run one after the other, a few milliseconds each.
    max: 1,
    min: 0,
    // Given back quickly, so an instance that has gone quiet does not sit on a slot.
    idleTimeoutMillis: isTransactionMode ? 10000 : 3000,
    connectionTimeoutMillis: 5000,
    // PgBouncer transaction mode doesn't support prepared statements
    ...(isTransactionMode && {
      statement_timeout: 15000,
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

const db = drizzle(pool, { schema });

export default db;
