import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "./schema";

// Prevent multiple pools during Next.js HMR in dev
const globalForDb = globalThis as unknown as {
  pgPool: Pool | undefined;
};

/**
 * The Supabase pooler has two doors on the same host. Port 5432 ("session mode") gives each
 * client its own database connection and only has 15 of them for the whole site: on a
 * serverless host, where every instance keeps its connection open while it sleeps, they run
 * out ("max clients reached in session mode") and every further request fails. Port 6543
 * ("transaction mode") lends a connection for the time of a query and serves hundreds of
 * clients with the same 15. The app needs nothing that only session mode offers, so a pooler
 * address given with 5432 is used through 6543. Set DB_KEEP_SESSION_MODE=1 to turn this off.
 */
const rawUrl = process.env.DATABASE_URL!;
const dbUrl = process.env.DB_KEEP_SESSION_MODE === "1" ? rawUrl : rawUrl.replace(/(\.pooler\.supabase\.com):5432\b/, "$1:6543");
const isTransactionMode = dbUrl.includes(":6543");

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: dbUrl,
    // One connection per server instance: the queries of a page share it and run one after
    // the other, a few milliseconds each.
    max: 1,
    min: 0,
    // Given back quickly, so an instance that has gone quiet does not sit on a slot.
    idleTimeoutMillis: isTransactionMode ? 10000 : 3000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

const db = drizzle(pool, { schema });

export default db;
