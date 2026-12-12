// Siembra el usuario admin desde CRM_ADMIN_EMAIL / CRM_ADMIN_PASSWORD.
// Idempotente: no duplica si el correo ya existe.
// El hash replica exactamente hashPassword de lib/crm-auth.ts (PBKDF2/SHA-256),
// para que verifyPassword del login lo valide sin cambios.
// Correr con: npm run db:seed
import { sql, end } from "./_sql.mjs";

const PBKDF2_ITER = 100_000;
const enc = new TextEncoder();

function toB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" },
    key,
    256
  );
  return new Uint8Array(bits);
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITER);
  return `pbkdf2$${PBKDF2_ITER}$${toB64(salt)}$${toB64(hash)}`;
}

const email = process.env.CRM_ADMIN_EMAIL;
const password = process.env.CRM_ADMIN_PASSWORD;

if (!email || !password) {
  console.error("Falta CRM_ADMIN_EMAIL o CRM_ADMIN_PASSWORD en .env.local.");
  process.exit(1);
}

const normalized = email.toLowerCase();
const existing = await sql`select id from users where email = ${normalized}`;

if (existing.length > 0) {
  console.log(`admin seed: ${normalized} ya existe, sin cambios.`);
} else {
  const passwordHash = await hashPassword(password);
  await sql`
    insert into users (email, name, password_hash, role, active, must_change_password)
    values (${normalized}, ${"Admin"}, ${passwordHash}, ${"admin"}, ${true}, ${false})
  `;
  console.log(`admin seed: ${normalized} creado como admin.`);
}

await end();
