// Tag `sql` para scripts: node-postgres en local (localhost/127.0.0.1) y Neon
// serverless en la nube, con la misma interfaz (devuelve filas).
import { neon } from "@neondatabase/serverless";
import pg from "pg";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Sin .env.local se usa el entorno.
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Falta DATABASE_URL.");
  process.exit(1);
}

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);

let sql;
let end = async () => {};
if (isLocal) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  sql = async (strings, ...values) => {
    let text = "";
    strings.forEach((s, i) => {
      text += s;
      if (i < values.length) text += "$" + String(i + 1);
    });
    const res = await client.query(text, values);
    return res.rows;
  };
  end = () => client.end();
} else {
  sql = neon(url);
}

export { sql, end };
