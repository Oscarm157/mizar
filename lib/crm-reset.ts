import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { users } from "./schema";

// Enlace para restablecer la contraseña. No se guarda nada en la base: el enlace va
// firmado junto con la contraseña y el correo actuales, así que deja de servir en
// cuanto cualquiera de los dos cambia (por eso es de un solo uso).
export const RESET_MINUTES = 60;

type Cuenta = { id: string; email: string; passwordHash: string };

function firma(u: Cuenta, exp: number): string {
  const secret = process.env.CRM_SECRET;
  if (!secret || secret.length < 16) throw new Error("CRM_SECRET is not set (or too short).");
  return createHmac("sha256", secret).update(`reset|${u.id}|${exp}|${u.email}|${u.passwordHash}`).digest("hex");
}

export function resetToken(u: Cuenta): string {
  const exp = Math.floor(Date.now() / 1000) + RESET_MINUTES * 60;
  return `${u.id}.${exp}.${firma(u, exp)}`;
}

/** Cuenta a la que pertenece el enlace; null si venció, ya se usó o está alterado. */
export async function findReset(token: string) {
  const m = /^([0-9a-f-]{36})\.(\d{10})\.([0-9a-f]{64})$/.exec(token);
  if (!m) return null;
  const exp = Number(m[2]);
  if (exp * 1000 < Date.now()) return null;
  const [u] = await db.select().from(users).where(eq(users.id, m[1]));
  if (!u || !u.active) return null;
  if (!timingSafeEqual(Buffer.from(m[3], "hex"), Buffer.from(firma(u, exp), "hex"))) return null;
  return u;
}
