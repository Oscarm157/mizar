// Copia el catálogo (properties, property_photos, estados) de una base origen a
// una destino. Sirve para subir a Neon lo que se cargó en el Postgres local.
// Uso: SOURCE_URL=postgres://...local TARGET_URL=postgres://...neon node scripts/copy-catalog.mjs
// No copia usuarios ni leads. El asesor de cada propiedad queda vacío.
import pg from "pg";
import { neon } from "@neondatabase/serverless";

const { SOURCE_URL, TARGET_URL } = process.env;
if (!SOURCE_URL || !TARGET_URL) {
  console.error("Faltan SOURCE_URL y TARGET_URL.");
  process.exit(1);
}
const src = new pg.Client({ connectionString: SOURCE_URL });
await src.connect();
const dst = neon(TARGET_URL);

const isJson = (v) => v !== null && typeof v === "object" && !(v instanceof Date);

async function copy(table, transform = (r) => r) {
  const { rows } = await src.query(`select * from ${table}`);
  for (const raw of rows) {
    const r = transform(raw);
    const cols = Object.keys(r);
    const vals = cols.map((c) => (isJson(r[c]) ? JSON.stringify(r[c]) : r[c]));
    const placeholders = cols.map((_, i) => "$" + (i + 1)).join(", ");
    const names = cols.map((c) => '"' + c + '"').join(", ");
    await dst.query(`insert into ${table} (${names}) values (${placeholders}) on conflict do nothing`, vals);
  }
  const [{ n }] = await dst.query(`select count(*)::int n from ${table}`);
  console.log(`${table}: ${rows.length} leídas, ${n} en destino`);
}

await copy("estados");
await copy("properties", (r) => ({ ...r, advisor_id: null }));
await copy("property_photos");
await src.end();
