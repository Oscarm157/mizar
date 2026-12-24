import { Resend } from "resend";

// Cliente Resend compartido. Se crea perezosamente y una sola vez para no abrir
// una instancia nueva por cada llamada (route de leads, cron de recordatorios, etc).
let client: Resend | null | undefined;

function getResendClient(): Resend | null {
  if (client === undefined) {
    client = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
  }
  return client;
}

export const MAIL_FROM = process.env.MAIL_FROM ?? "Mizar <onboarding@resend.dev>";

/**
 * Envía un correo con Resend. Si no hay RESEND_API_KEY configurada, no revienta:
 * devuelve { ok: false } para que el llamador decida si es un fallo silencioso
 * (notificación best-effort) o algo que debe reportar.
 */
export async function sendEmail(opts: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  /** A dónde va la respuesta, si no es al remitente. */
  replyTo?: string;
}): Promise<{ ok: true } | { ok: false; error: string; detail?: string }> {
  const resend = getResendClient();
  if (!resend) return { ok: false, error: "no_api_key" };
  try {
    // El SDK no lanza excepción cuando Resend rechaza el correo: lo devuelve en `error`.
    const { error } = await resend.emails.send({ from: MAIL_FROM, to: opts.to, subject: opts.subject, html: opts.html, text: opts.text, replyTo: opts.replyTo });
    if (error) {
      console.error("email: rejected", error.name, error.message);
      return { ok: false, error: "send_failed", detail: error.message };
    }
    return { ok: true };
  } catch (err) {
    console.error("email: send failed", err);
    return { ok: false, error: "send_failed" };
  }
}

/** Escapa texto para insertarlo seguro en HTML de correo. */
export function escHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
