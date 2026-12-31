import { eq } from "drizzle-orm";
import { db } from "./db";
import { siteContent } from "./schema";
import { CLASES_TIPO, type TipoInmueble, type TipoPropio } from "@/components/propiedades/data";

// Prefijo "crm.": lib/content.ts no lo expone como contenido público.
const KEY = "crm.tipos";
export const MAX_TIPOS = 20;

function normalizar(raw: unknown): TipoPropio[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((t) => typeof t?.label === "string" && t.label.trim() && typeof t.value === "string" && CLASES_TIPO.some((c) => t.value.startsWith(`${c.value}.`)))
    .map((t) => ({ value: t.value as TipoInmueble, label: t.label.trim().slice(0, 30) }))
    .slice(0, MAX_TIPOS);
}

/** Lanza si la base falla: quien guarda no debe partir de una lista vacía por error. */
export async function leerTiposPropios(): Promise<TipoPropio[]> {
  if (!process.env.DATABASE_URL) return [];
  const [row] = await db.select({ value: siteContent.value }).from(siteContent).where(eq(siteContent.key, KEY));
  return row ? normalizar(JSON.parse(row.value)) : [];
}

export async function getTiposPropios(): Promise<TipoPropio[]> {
  return leerTiposPropios().catch(() => []);
}

export async function saveTiposPropios(tipos: TipoPropio[], userId: string) {
  const value = JSON.stringify(normalizar(tipos));
  await db
    .insert(siteContent)
    .values({ key: KEY, value, type: "text", updatedBy: userId })
    .onConflictDoUpdate({ target: siteContent.key, set: { value, updatedBy: userId, updatedAt: new Date() } });
}
