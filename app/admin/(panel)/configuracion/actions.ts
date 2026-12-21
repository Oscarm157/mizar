"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/crm-session";
import { getCrmConfig, normalizarConfig, saveCrmConfig, type CrmConfig } from "@/lib/crm-config";

export async function guardarConfig(cfg: Omit<CrmConfig, "asignacion"> & { asignacion: Omit<CrmConfig["asignacion"], "ultimoTurno"> }): Promise<{ error?: string }> {
  const me = await requireAdmin();
  const actual = await getCrmConfig();
  const nuevo = normalizarConfig({ ...cfg, asignacion: { ...cfg.asignacion, ultimoTurno: actual.asignacion.ultimoTurno } });

  const { modo, personaId, participantes } = nuevo.asignacion;
  if (modo === "persona" && !personaId) return { error: "Elige a la persona que recibirá todos los leads." };
  if ((modo === "turnos" || modo === "equilibrado" || modo === "aleatorio") && participantes.length === 0)
    return { error: "Marca al menos a una persona para el reparto." };

  await saveCrmConfig(nuevo, me.id);
  revalidatePath("/admin/configuracion");
  return {};
}
