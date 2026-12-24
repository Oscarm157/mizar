"use server";

import { requireUser } from "@/lib/crm-session";
import { sendEmail } from "@/lib/email";
import { MUESTRAS } from "@/lib/emails-muestra";

/** Envía un correo de muestra. El destino siempre es la sesión actual, nunca lo que mande el navegador. */
export async function enviarPrueba(id: string): Promise<{ ok: boolean; text: string }> {
  const me = await requireUser();
  if (!me.isDeveloper) throw new Error("forbidden");
  const m = MUESTRAS.find((x) => x.id === id);
  if (!m) return { ok: false, text: "Ese correo no existe." };
  const r = await sendEmail({ ...m.correo, to: me.email, subject: `[Prueba] ${m.correo.subject}` });
  if (r.ok) return { ok: true, text: "Enviado. Revisa tu bandeja y, si no está, la carpeta de spam." };
  return {
    ok: false,
    text: r.error === "no_api_key" ? "Falta la clave de Resend en Vercel." : `Resend no lo aceptó: ${r.detail ?? "sin detalle"}`,
  };
}
