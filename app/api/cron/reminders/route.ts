import { and, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { leadActivities, leads, users } from "@/lib/schema";
import { ACTIVITY_TYPE_LABELS } from "@/lib/crm-status";
import { getCrmConfig } from "@/lib/crm-config";
import { sendEmail, escHtml as esc } from "@/lib/email";

export const runtime = "nodejs";

const dtFmt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Tijuana",
});

/**
 * Cron diario (ver vercel.json). Busca actividades vencidas sin recordatorio
 * enviado, agrupa por usuario dueño y manda un correo resumen por usuario.
 * Vercel agrega automáticamente `Authorization: Bearer $CRON_SECRET` a la
 * invocación programada; cualquier otra llamada sin ese header se rechaza.
 */
export async function GET(req: Request) {
  const start = Date.now();

  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Regla "Aviso de tareas vencidas" de /admin/configuracion.
  if (!(await getCrmConfig()).avisoVencidas) return Response.json({ ok: true, desactivado: true });

  const due = await db
    .select({
      activityId: leadActivities.id,
      type: leadActivities.type,
      dueAt: leadActivities.dueAt,
      leadId: leads.id,
      leadName: leads.name,
      userId: users.id,
      userEmail: users.email,
      userName: users.name,
    })
    .from(leadActivities)
    .innerJoin(leads, eq(leadActivities.leadId, leads.id))
    // Avisa a quien la programó; las automáticas no tienen autor y van al asesor
    // del lead. Sin ninguno de los dos no hay a quién avisar.
    .innerJoin(users, eq(users.id, sql`coalesce(${leadActivities.createdBy}, ${leads.assignedTo})`))
    .where(
      and(
        isNotNull(leadActivities.dueAt),
        lte(leadActivities.dueAt, new Date()),
        isNull(leadActivities.completedAt),
        isNull(leadActivities.reminderSentAt)
      )
    );

  type Row = (typeof due)[number];
  const byUser = new Map<string, { email: string; name: string; rows: Row[] }>();
  for (const r of due) {
    const g = byUser.get(r.userId) ?? { email: r.userEmail, name: r.userName, rows: [] };
    g.rows.push(r);
    byUser.set(r.userId, g);
  }

  let usersNotified = 0;
  let usersFailed = 0;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://mizar.mx";

  for (const [, g] of byUser) {
    const rowsHtml = g.rows
      .map(
        (r) => `
        <tr>
          <td style="padding:6px 12px 6px 0;color:#5b6678">${esc(ACTIVITY_TYPE_LABELS[r.type])}</td>
          <td style="padding:6px 12px 6px 0"><strong>${esc(r.leadName ?? "Sin nombre")}</strong></td>
          <td style="padding:6px 0;color:#5b6678">${esc(dtFmt.format(new Date(r.dueAt!)))}</td>
        </tr>`
      )
      .join("");

    const result = await sendEmail({
      to: g.email,
      subject: `${g.rows.length} actividad${g.rows.length === 1 ? "" : "es"} pendiente${g.rows.length === 1 ? "" : "s"} en Mizar`,
      html: `
        <h2 style="margin:0 0 16px;font-family:sans-serif;color:#16203a">Actividades pendientes</h2>
        <p style="margin:0 0 16px;font-family:sans-serif;font-size:14px;color:#16203a">Hola ${esc(g.name)}, tienes actividades vencidas o de hoy sin completar:</p>
        <table style="font-family:sans-serif;font-size:14px;border-collapse:collapse">
          ${rowsHtml}
        </table>
        <p style="margin:16px 0 0;font-family:sans-serif;font-size:13px"><a href="${appUrl}/admin/leads" style="color:#2456e6">Ver leads en el panel</a></p>
      `.trim(),
    });

    if (result.ok) {
      usersNotified++;
      await db
        .update(leadActivities)
        .set({ reminderSentAt: new Date() })
        .where(
          inArray(
            leadActivities.id,
            g.rows.map((r) => r.activityId)
          )
        );
    } else {
      usersFailed++;
      console.error("cron/reminders: envío fallido", { email: g.email, error: result.error });
    }
  }

  const ms = Date.now() - start;
  console.log(
    JSON.stringify({
      job: "cron/reminders",
      ms,
      activitiesFound: due.length,
      usersNotified,
      usersFailed,
    })
  );

  return Response.json({ ok: true, activitiesFound: due.length, usersNotified, usersFailed, ms });
}
