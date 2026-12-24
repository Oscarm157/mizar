import { randomUUID } from "node:crypto";
import { and, eq, gt, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { leads, leadEvents, leadComments, leadActivities, properties, type LeadQualification } from "@/lib/schema";
import { asignarLeadNuevo } from "@/lib/lead-assign";
import { verifyTurnstile } from "@/lib/turnstile";
import { linkChatSession } from "@/lib/chat/sessions";
import { sendEmail, escHtml as esc } from "@/lib/email";

export const runtime = "nodejs";

// Rate limit por IP, best-effort (en memoria, por instancia).
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  if (recent.length === 0) hits.delete(ip);
  else hits.set(ip, recent);
  return recent.length > RATE_MAX;
}

const q = (max: number) => z.string().trim().max(max).optional();

const Body = z
  .object({
    name: z.string().trim().min(1).max(200),
    email: z.string().trim().email().max(200).optional().or(z.literal("")),
    phone: z.string().trim().max(60).optional(),
    source: z.enum(["form", "chat"]),
    sourceUrl: q(500),
    propertyId: z.string().uuid().optional(),
    qualification: z
      .object({
        perfil: q(80),
        interes: q(300),
        ubicacion: q(300),
        presupuesto: q(120),
        formaPago: q(120),
        urgencia: q(120),
        propiedad: q(300),
        empresa: q(300),
        mensaje: q(2000),
      })
      .partial()
      .strip()
      .optional(),
    // Conversación del chatbot: se guarda como comentario del lead para contexto.
    transcript: z
      .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(3000) }))
      .max(30)
      .optional(),
    sessionId: z.string().uuid().optional(),
    honeypot: z.string().optional(),
    turnstileToken: z.string().optional(),
    utmSource: q(120),
    utmCampaign: q(120),
    utmMedium: q(120),
  })
  // Basta un canal de contacto: el chat a veces solo consigue WhatsApp.
  .refine((d) => Boolean(d.email) || Boolean(d.phone && d.phone.replace(/\D/g, "").length >= 8), {
    message: "contacto requerido",
  });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const data = parsed.data;

  // Honeypot: si el campo trampa viene con valor, es un bot. Se responde ok para no
  // darle señal, pero no se inserta nada.
  if (data.honeypot && data.honeypot.trim()) {
    return Response.json({ ok: true });
  }

  // Turnstile (solo formulario; el chat ya pasó por su propio rate limit).
  if (data.source === "form" && !(await verifyTurnstile(data.turnstileToken, ip))) {
    return Response.json({ ok: false, error: "captcha" }, { status: 403 });
  }

  const { name } = data;
  const email = data.email || null;
  const phone = data.phone || null;

  // Solo se guardan las claves conocidas de qualification, ya validadas y acotadas.
  const qual: LeadQualification = {};
  for (const [k, v] of Object.entries(data.qualification ?? {})) {
    if (v) qual[k as keyof LeadQualification] = v;
  }
  const qualification = Object.keys(qual).length ? qual : null;

  // Dedupe: mismo correo o teléfono en los últimos 10 min (doble envío, refresh o spam).
  const dupConds = [
    email ? eq(leads.email, email) : undefined,
    phone ? eq(leads.phone, phone) : undefined,
  ].filter(Boolean) as ReturnType<typeof eq>[];
  const recent = await db
    .select({ id: leads.id })
    .from(leads)
    .where(and(or(...dupConds), gt(leads.createdAt, new Date(Date.now() - 10 * 60 * 1000))))
    .limit(1);
  if (recent.length) return Response.json({ ok: true });

  // El propertyId puede llegar con un UUID válido pero inexistente; sin esto la
  // FK reventaría el insert con un 500 crudo. Se descarta si no existe.
  let propertyId = data.propertyId ?? null;
  if (propertyId) {
    const exists = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.id, propertyId))
      .limit(1);
    if (!exists.length) propertyId = null;
  }

  // neon-http no soporta transacciones; se usa db.batch con un id pre-generado para
  // encadenar el lead y su evento en un solo envío.
  const leadId = randomUUID();
  // Reglas de /admin/configuracion: a quién se asigna y la tarea de primer contacto.
  const asig = await asignarLeadNuevo({ ubicacion: qual.ubicacion, propertyId });
  try {
    await db.batch([
      db.insert(leads).values({
        id: leadId,
        name,
        email,
        phone,
        source: data.source,
        qualification,
        propertyId,
        utmSource: data.utmSource ?? null,
        utmCampaign: data.utmCampaign ?? null,
        utmMedium: data.utmMedium ?? null,
        assignedTo: asig.userId,
      }),
      db.insert(leadEvents).values({
        leadId,
        kind: "created",
        detail:
          data.source === "chat"
            ? `Lead creado por el asistente del sitio${data.sourceUrl ? ` en ${data.sourceUrl}` : ""}`
            : `Lead creado desde el formulario${data.sourceUrl ? ` en ${data.sourceUrl}` : ""}`,
      }),
      ...(asig.userId
        ? [
            db.insert(leadEvents).values({
              leadId,
              kind: "assigned",
              detail: `Asignado automáticamente a ${asig.nombre} (${asig.motivo})`,
            }),
          ]
        : []),
      ...(asig.tarea.activa
        ? [
            db.insert(leadActivities).values({
              leadId,
              type: "llamada",
              note: `Primer contacto con el lead nuevo (tarea automática: contactar en menos de ${asig.tarea.horas} h)`,
              dueAt: new Date(Date.now() + asig.tarea.horas * 60 * 60 * 1000),
            }),
          ]
        : []),
      ...(data.transcript?.length
        ? [
            db.insert(leadComments).values({
              leadId,
              body:
                "Conversación con el asistente:\n\n" +
                data.transcript
                  .map((m) => `${m.role === "user" ? "Visitante" : "Asistente"}: ${m.content}`)
                  .join("\n\n"),
            }),
          ]
        : []),
    ]);
  } catch (err) {
    console.error("leads: insert failed", err);
    return Response.json({ ok: false, error: "server" }, { status: 500 });
  }

  // Liga la conversación del chat con el lead (la sección Conversaciones del CRM).
  if (data.source === "chat" && data.sessionId) {
    await linkChatSession(data.sessionId, leadId, data.transcript ?? []).catch((e) =>
      console.error("leads: no se ligó la conversación", e)
    );
  }

  // Notificación por correo. Si no hay RESEND_API_KEY o destinatario, se omite sin romper.
  // Buzón de ventas que indicó el cliente; LEAD_RECIPIENT lo sustituye si se define.
  const destinatarios = [process.env.LEAD_RECIPIENT || "ventasmizarmx@gmail.com", asig.email].filter((x): x is string => Boolean(x));
  if (asig.avisar && destinatarios.length) {
    const rows = (
      [
        ["Perfil", qual.perfil],
        ["Interés", qual.interes],
        ["Ubicación", qual.ubicacion],
        ["Presupuesto", qual.presupuesto],
        ["Forma de pago", qual.formaPago],
        ["Propiedad", qual.propiedad],
        ["Teléfono", phone ?? undefined],
        ["Canal", data.source === "chat" ? "Asistente IA" : "Formulario"],
        ["Fuente", data.utmSource],
        ["Origen", data.sourceUrl],
        ["Campaña", data.utmCampaign],
      ] as const
    )
      .filter(([, v]) => v)
      .map(([label, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#5b6678">${label}</td><td>${esc(v)}</td></tr>`)
      .join("");

    // El lead ya quedó guardado; el correo es best-effort, no bloquea la respuesta.
    await sendEmail({
      to: [...new Set(destinatarios)],
      subject: `Nuevo lead: ${name}`,
      html: `
        <h2 style="margin:0 0 16px;font-family:sans-serif;color:#011f5b">Nuevo lead</h2>
        <table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
          <tr><td style="padding:4px 12px 4px 0;color:#5b6678">Nombre</td><td><strong>${esc(name)}</strong></td></tr>
          <tr><td style="padding:4px 12px 4px 0;color:#5b6678">Email</td><td>${esc(email ?? "")}</td></tr>
          ${asig.nombre ? `<tr><td style="padding:4px 12px 4px 0;color:#5b6678">Asignado a</td><td>${esc(asig.nombre)}</td></tr>` : ""}
          ${rows}
        </table>
        ${qual.mensaje ? `<p style="margin:16px 0 0;font-family:sans-serif;font-size:14px;color:#011f5b"><strong>Mensaje:</strong><br/>${esc(qual.mensaje)}</p>` : ""}
      `.trim(),
    });
  }

  return Response.json({ ok: true });
}
