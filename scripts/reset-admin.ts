// Pone una contraseña temporal nueva al admin en la base indicada por
// DATABASE_URL y obliga a cambiarla en el primer ingreso. La contraseña se
// escribe solo en el archivo que se pase como argumento (nunca en pantalla).
//   npx tsx --env-file=.env.neon scripts/reset-admin.ts <archivo-salida>
import { writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "../lib/crm-auth";

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("Falta el archivo de salida");
  const email = (process.env.CRM_ADMIN_EMAIL ?? "admin@mizar.mx").toLowerCase();
  const password = randomBytes(9).toString("base64url");
  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql.query(
    "update users set password_hash = $1, must_change_password = true where email = $2 returning id",
    [await hashPassword(password), email]
  );
  if (rows.length !== 1) throw new Error(`No se encontró el usuario ${email}`);
  writeFileSync(out, password, { mode: 0o600 });
  console.log(`Contraseña temporal de ${email} actualizada.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
