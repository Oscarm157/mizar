// Reglas del CRM que el propio equipo ajusta desde /admin/leads/configuracion y /admin/configuracion.
// Se guardan como JSON en site_content (clave "crm.config"); lib/content.ts
// excluye las claves "crm.*" del contenido público.
import { eq } from "drizzle-orm";
import { db } from "./db";
import { siteContent } from "./schema";

export const CRM_CONFIG_KEY = "crm.config";

import { MODOS, MENU_CRM, ordenMenu, CRM_CONFIG_DEFAULT, type CrmConfig, type ModoAsignacion } from "./crm-config-shared";
export { MODOS, CRM_CONFIG_DEFAULT, type CrmConfig, type ModoAsignacion };

export function normalizarConfig(raw: unknown): CrmConfig {
  const r = (raw ?? {}) as Partial<CrmConfig>;
  const a = (r.asignacion ?? {}) as Partial<CrmConfig["asignacion"]>;
  const modo = MODOS.some((m) => m.value === a.modo) ? (a.modo as ModoAsignacion) : "manual";
  const horas = Number(r.tareaAuto?.horas);
  return {
    asignacion: {
      modo,
      previo: modo !== "manual" ? modo : MODOS.some((m) => m.value === a.previo && m.value !== "manual") ? (a.previo as ModoAsignacion) : null,
      personaId: typeof a.personaId === "string" && a.personaId ? a.personaId : null,
      participantes: Array.isArray(a.participantes) ? a.participantes.filter((x) => typeof x === "string") : [],
      ultimoTurno: typeof a.ultimoTurno === "string" ? a.ultimoTurno : null,
    },
    zonas: Array.isArray(r.zonas)
      ? r.zonas
          .filter((z) => z && typeof z.texto === "string" && z.texto.trim() && typeof z.userId === "string" && z.userId)
          .map((z) => ({ texto: z.texto.trim().slice(0, 80), userId: z.userId, activa: z.activa !== false }))
          .slice(0, 20)
      : [],
    tareaAuto: {
      activa: r.tareaAuto?.activa !== false,
      horas: Number.isFinite(horas) && horas >= 1 && horas <= 168 ? Math.round(horas) : 24,
    },
    avisoLead: r.avisoLead !== false,
    avisoVencidas: r.avisoVencidas !== false,
    menu: {
      orden: ordenMenu(Array.isArray(r.menu?.orden) ? r.menu.orden : []),
      ocultos: MENU_CRM.filter((m) => !m.fija && Array.isArray(r.menu?.ocultos) && r.menu.ocultos.includes(m.key)).map((m) => m.key),
    },
  };
}

export async function getCrmConfig(): Promise<CrmConfig> {
  try {
    const [row] = await db.select({ value: siteContent.value }).from(siteContent).where(eq(siteContent.key, CRM_CONFIG_KEY));
    return normalizarConfig(row ? JSON.parse(row.value) : null);
  } catch {
    return CRM_CONFIG_DEFAULT;
  }
}

export async function saveCrmConfig(cfg: CrmConfig, userId?: string | null) {
  const value = JSON.stringify(normalizarConfig(cfg));
  await db
    .insert(siteContent)
    .values({ key: CRM_CONFIG_KEY, value, type: "text", updatedBy: userId ?? null })
    .onConflictDoUpdate({ target: siteContent.key, set: { value, updatedBy: userId ?? null, updatedAt: new Date() } });
}
