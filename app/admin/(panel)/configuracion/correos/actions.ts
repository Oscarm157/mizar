"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/crm-session";
import { getCrmConfig, saveCrmConfig } from "@/lib/crm-config";
import { sendEmail } from "@/lib/email";
import { marcarPrueba } from "@/lib/emails";
import { MUESTRAS, type ReglaCorreo } from "@/lib/emails-muestra";

type Resultado = { ok: boolean; text: string };

// Tope de pruebas por persona, para no gastar la cuota de envío ni molestar a
// nadie. En memoria, por instancia, como los demás límites del sitio.
const VENTANA_MS = 10 * 60_000;
const MAX_PRUEBAS = 10;
const envios = new Map<string, number[]>();

/** Envía un correo de muestra, siempre marcado como prueba, a una sola dirección. */
export async function enviarPrueba(id: string, destino: string): Promise<Resultado> {
  const me = await requireAdmin();
  const m = MUESTRAS.find((x) => x.id === id);
  if (!m) return { ok: false, text: "Ese correo no existe." };
  const to = z.string().trim().email().max(200).safeParse(destino);
  if (!to.success) return { ok: false, text: "Escribe un correo válido, por ejemplo nombre@gmail.com." };

  const ahora = Date.now();
  const recientes = (envios.get(me.id) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= MAX_PRUEBAS) return { ok: false, text: "Ya enviaste varias pruebas. Espera unos minutos." };
  envios.set(me.id, [...recientes, ahora]);

  const r = await sendEmail({ ...marcarPrueba(m.correo), to: to.data });
  if (r.ok) return { ok: true, text: `Prueba de “${m.nombre}” enviada a ${to.data}. Si no aparece, busca en Promociones y en Spam.` };
  return {
    ok: false,
    text: r.error === "no_api_key" ? "El envío de correos no está configurado." : "No se pudo enviar. Revisa la dirección e intenta de nuevo.",
  };
}

/** Enciende o apaga un aviso. Leads, Configuración muestra su estado y trae aquí para cambiarlo. */
export async function guardarAviso(regla: ReglaCorreo, activo: boolean): Promise<void> {
  const me = await requireAdmin();
  if (!MUESTRAS.some((m) => m.regla === regla)) throw new Error("regla desconocida");
  await saveCrmConfig({ ...(await getCrmConfig()), [regla]: activo === true }, me.id);
}
