import { drizzle } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

type DB = ReturnType<typeof drizzle<typeof schema>>;

let client: DB | undefined;

// Producción: Neon por HTTP. Desarrollo: si DATABASE_URL apunta a un Postgres
// local (localhost/127.0.0.1) se usa node-postgres, porque neon-http solo habla
// con endpoints de Neon. node-postgres no trae `batch`, así que se emula
// ejecutando las queries en orden (suficiente para desarrollo).
function getClient(): DB {
  if (client) return client;
  const url = process.env.DATABASE_URL!;
  if (/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
    const pg = drizzlePg(url, { schema }) as unknown as DB & {
      batch?: (qs: readonly PromiseLike<unknown>[]) => Promise<unknown[]>;
    };
    pg.batch = (async (qs: readonly PromiseLike<unknown>[]) => {
      const out: unknown[] = [];
      for (const q of qs) out.push(await q);
      return out;
    }) as never;
    client = pg;
  } else {
    client = drizzle(neon(url), { schema });
  }
  return client;
}

export const db = new Proxy({} as DB, {
  get(_t, prop) {
    const c = getClient();
    const v = c[prop as keyof DB];
    return typeof v === "function" ? v.bind(c) : v;
  },
});
