// Lectura del contenido editable del sitio, compatible con SSG/ISR.
// Una sola query cacheada por render, etiquetada para invalidar al guardar.
import { unstable_cache } from "next/cache";
import { db } from "./db";
import { siteContent } from "./schema";

export const SITE_CONTENT_TAG = "site-content";

const loadAll = unstable_cache(
  async (): Promise<Record<string, string>> => {
    try {
      const rows = await db.select().from(siteContent);
      // Las claves "crm.*" son configuración interna del panel, no contenido del sitio.
      return Object.fromEntries(rows.filter((r) => !r.key.startsWith("crm.")).map((r) => [r.key, r.value]));
    } catch {
      // Si la tabla aún no existe, se opera con los fallbacks de cada componente.
      return {};
    }
  },
  ["site-content-map"],
  { tags: [SITE_CONTENT_TAG] }
);

// Resuelve una key contra la DB; si no existe, devuelve el fallback hardcodeado.
export async function content(key: string, fallback: string): Promise<string> {
  const map = await loadAll();
  return map[key] ?? fallback;
}

// Resuelve varias keys de una vez (mismo fetch cacheado).
export async function contentMany(
  entries: Record<string, string>
): Promise<Record<string, string>> {
  const map = await loadAll();
  const out: Record<string, string> = {};
  for (const [key, fallback] of Object.entries(entries)) {
    out[key] = map[key] ?? fallback;
  }
  return out;
}
