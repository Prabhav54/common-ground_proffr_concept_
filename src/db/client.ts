import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "@/lib/env";
import * as schema from "./schema";

function connect() {
  const { DATABASE_URL, DATABASE_AUTH_TOKEN } = env();
  const client = createClient({ url: DATABASE_URL, authToken: DATABASE_AUTH_TOKEN });
  return drizzle(client, { schema });
}

type Db = ReturnType<typeof connect>;

// Reuse one connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { db?: Db };

export const db: Db = globalForDb.db ?? connect();
if (process.env.NODE_ENV !== "production") globalForDb.db = db;

export { schema };
