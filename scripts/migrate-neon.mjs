// Aplica las migraciones de ./drizzle por HTTP (driver serverless de Neon).
// Útil donde el puerto 5432 no está disponible. Uso:
//   node --env-file=.env.neon scripts/migrate-neon.mjs
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

if (!process.env.DATABASE_URL) {
  console.error("Falta DATABASE_URL.");
  process.exit(1);
}
const db = drizzle(neon(process.env.DATABASE_URL));
await migrate(db, { migrationsFolder: "./drizzle" });
console.log("Migraciones aplicadas.");
