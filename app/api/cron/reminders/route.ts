import { and, eq, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { leadActivities, leads, users } from "@/lib/schema";
import { ACTIVITY_TYPE_LABELS } from "@/lib/crm-status";
import { getCrmConfig } from "@/lib/crm-config";
import { sendEmail } from "@/lib/email";
import { correoVencidas } from "@/lib/emails";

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

  // Regla "Aviso de tareas vencidas" de Configuración, Correos.
  if (!(await getCrmConfig()).avisoVencidas) return Response.json({ ok: true, desactivado: true });

  const due = await db
    .select({
      activityId: leadActivities.id,
      type: leadActivities.type,
      dueAt: leadActivities.dueAt,
      leadId: leads.id,
      leadName: leads.name,
      leadPhone: leads.phone,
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

  for (const [, g] of byUser) {
    const result = await sendEmail({
      to: g.email,
      ...correoVencidas({
        nombre: g.name,
        tareas: g.rows.map((r) => ({
          leadId: r.leadId,
          lead: r.leadName ?? "Lead sin nombre",
          telefono: r.leadPhone,
          tipo: ACTIVITY_TYPE_LABELS[r.type],
          vencio: dtFmt.format(new Date(r.dueAt!)),
        })),
      }),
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
