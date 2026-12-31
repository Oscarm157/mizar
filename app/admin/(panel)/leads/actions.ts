"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { del } from "@vercel/blob";
import { z } from "zod";
import { db } from "@/lib/db";
import { leads, leadComments, leadEvents, leadFiles, leadActivities, users } from "@/lib/schema";
import { requireUser, requireAdmin, requireLeadAccess } from "@/lib/crm-session";
import { isReadOnly } from "@/lib/crm-permissions";
import { STATUS_LABELS, STATUS_ORDER, ACTIVITY_TYPE_ORDER } from "@/lib/crm-status";
import { parseMxLocal } from "@/lib/crm-format";
import type { LeadStatus, ActivityType } from "@/lib/schema";

// Inserta un evento de bitácora. Nunca bloquea la acción si el log falla.
async function logEvent(
  leadId: string,
  userId: string | null,
  kind: string,
  detail: string
) {
  try {
    await db.insert(leadEvents).values({ leadId, userId, kind, detail });
  } catch {
    /* el log no debe tumbar la operación */
  }
}

// ---- Crear ----

const createSchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  canal: z.string().trim().max(30).optional(),
  lona: z.string().trim().max(20).optional(),
  perfil: z.string().trim().max(40).optional(),
});

export async function createLead(formData: FormData) {
  const me = await requireUser();
  if (isReadOnly(me.role)) return; // el rol lector no crea leads

  const parsed = createSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    canal: formData.get("canal") || undefined,
    lona: formData.get("lona") || undefined,
    perfil: formData.get("perfil") || undefined,
  });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  const { name, canal, lona, perfil } = parsed.data;
  const email = parsed.data.email?.trim() || null;
  const phone = parsed.data.phone?.trim() || null;
  if (!email && !phone) return; // exige al menos un dato de contacto

  const id = randomUUID();
  // db.batch: lead + evento de creación en un solo viaje (neon-http no tiene transaction).
  await db.batch([
    db.insert(leads).values({
      id,
      name,
      email,
      phone,
      source: "manual",
      status: "new",
      // Canal elegido por el asesor ("¿cómo llegó?"); ver lib/lead-channel.
      utmSource: canal || null,
      utmMedium: canal ? "manual" : null,
      utmCampaign: canal === "lona" && lona ? `lona-${lona}` : null,
      qualification: perfil ? { perfil } : null,
      // Se asigna a quien lo crea para que un agente conserve acceso a su propio lead.
      // El desarrollador no participa en ventas: el suyo queda sin asignar.
      assignedTo: me.isDeveloper ? null : me.id,
    }),
    db.insert(leadEvents).values({
      leadId: id,
      userId: me.id,
      kind: "created",
      detail: "Lead creado manualmente",
    }),
  ]);

  revalidatePath("/admin/leads");
  revalidatePath("/admin");
  redirect(`/admin/leads/${id}`);
}

// ---- Editar detalles ----

const QUAL_KEYS = [
  "perfil",
  "interes",
  "propiedad",
  "ubicacion",
  "presupuesto",
  "formaPago",
  "urgencia",
  "empresa",
  "mensaje",
  "resumen",
] as const;

const detailsSchema = z.object({
  name: z.string().trim(),
  email: z.string().trim(),
  phone: z.string().trim(),
  source: z.enum(["form", "chat", "manual"]),
  valueAmount: z.string(),
  ...Object.fromEntries(QUAL_KEYS.map((k) => [k, z.string().trim().optional()])),
}) as z.ZodType<
  { name: string; email: string; phone: string; source: "form" | "chat" | "manual"; valueAmount: string } & Partial<
    Record<(typeof QUAL_KEYS)[number], string>
  >
>;

export async function updateLeadDetails(id: string, formData: FormData) {
  const { user: me } = await requireLeadAccess(id);

  const parsed = detailsSchema.safeParse({
    name: formData.get("name") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    source: formData.get("source") ?? "manual",
    valueAmount: formData.get("valueAmount") ?? "",
    // Campos ausentes del form quedan undefined y no se tocan (merge abajo).
    ...Object.fromEntries(
      QUAL_KEYS.filter((k) => formData.has(k)).map((k) => [k, String(formData.get(k) ?? "")])
    ),
  });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");
  const d = parsed.data;

  // Se parte de la calificación existente para no perder lo que capturó el chat.
  const [current] = await db.select({ q: leads.qualification }).from(leads).where(eq(leads.id, id));
  const qualification: Record<string, string> = { ...((current?.q as Record<string, string>) ?? {}) };
  for (const k of QUAL_KEYS) {
    const v = d[k];
    if (v === undefined) continue;
    if (v) qualification[k] = v;
    else delete qualification[k];
  }

  const valueDigits = d.valueAmount.replace(/\D/g, "");
  const valueAmount = valueDigits === "" ? null : parseInt(valueDigits, 10);

  await db
    .update(leads)
    .set({
      name: d.name || null,
      email: d.email || null,
      phone: d.phone || null,
      source: d.source,
      qualification: Object.keys(qualification).length ? qualification : null,
      valueAmount,
      updatedAt: new Date(),
    })
    .where(eq(leads.id, id));
  await logEvent(id, me.id, "edit", "Detalles actualizados");
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin/leads");
}

// ---- Cambiar estado ----

const statusSchema = z.enum(STATUS_ORDER as [LeadStatus, ...LeadStatus[]]);

export async function updateLeadStatus(id: string, status: LeadStatus) {
  const { user: me } = await requireLeadAccess(id);
  const parsed = statusSchema.safeParse(status);
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  const closedAt = status === "won" || status === "lost" ? new Date() : null;
  await db
    .update(leads)
    .set({ status, closedAt, updatedAt: new Date() })
    .where(eq(leads.id, id));
  await logEvent(id, me.id, "status", `Estado cambiado a ${STATUS_LABELS[status]}`);
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin/leads");
  revalidatePath("/admin/leads/kanban");
  revalidatePath("/admin");
}

// ---- Asignar responsable (solo admin) ----

const assignSchema = z.object({ userId: z.string().uuid().nullable() });

export async function assignLead(id: string, userId: string | null) {
  const me = await requireAdmin();
  const parsed = assignSchema.safeParse({ userId });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  let label = "Sin asignar";
  let assignee: string | null = null;
  if (parsed.data.userId) {
    const u = await db
      .select({ name: users.name })
      .from(users)
      .where(and(eq(users.id, parsed.data.userId), eq(users.active, true), eq(users.isDeveloper, false)));
    if (!u[0]) return; // ignora usuario desconocido o inactivo
    assignee = parsed.data.userId;
    label = `Asignado a ${u[0].name}`;
  }
  await db
    .update(leads)
    .set({ assignedTo: assignee, updatedAt: new Date() })
    .where(eq(leads.id, id));
  await logEvent(id, me.id, "assign", label);
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin/leads/kanban");
  revalidatePath("/admin/leads");
}

// ---- Notas ----

const commentSchema = z.object({ body: z.string().trim().min(1) });

export async function addLeadComment(id: string, formData: FormData) {
  const { user: me } = await requireLeadAccess(id);
  const parsed = commentSchema.safeParse({ body: formData.get("body") ?? "" });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  await db.insert(leadComments).values({ leadId: id, userId: me.id, body: parsed.data.body });
  await logEvent(id, me.id, "note", "Nota agregada");
  revalidatePath(`/admin/leads/${id}`);
}

// ---- Actividades (llamada, correo, cotización, seguimiento, reunión, visita, tarea) ----

const addActivitySchema = z.object({
  type: z.enum(ACTIVITY_TYPE_ORDER as [ActivityType, ...ActivityType[]]),
  note: z.string().trim().optional(),
  dueAt: z.string().trim().optional(),
});

export async function addLeadActivity(id: string, formData: FormData) {
  const { user: me } = await requireLeadAccess(id);
  const parsed = addActivitySchema.safeParse({
    type: formData.get("type") ?? "",
    note: formData.get("note") ?? "",
    dueAt: formData.get("dueAt") ?? "",
  });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");
  const { type, note, dueAt } = parsed.data;

  // El input no lleva zona horaria: "09:00" significa 9:00 en Tijuana, no
  // en el huso donde corra el servidor.
  let due: Date | null = null;
  if (dueAt) {
    due = parseMxLocal(dueAt);
    if (!due) throw new Error("Fecha inválida.");
  }

  await db.insert(leadActivities).values({
    leadId: id,
    type,
    note: note || null,
    dueAt: due,
    createdBy: me.id,
  });
  revalidatePath(`/admin/leads/${id}`);
  revalidatePath("/admin");
}

const completeActivitySchema = z.object({ activityId: z.string().uuid() });

export async function completeLeadActivity(activityId: string) {
  const parsed = completeActivitySchema.safeParse({ activityId });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  // El leadId no lo manda el cliente: se carga de la actividad real y ahí se
  // verifica el acceso, para no confiar en un leadId que el cliente pudiera alterar.
  const rows = await db
    .select({ leadId: leadActivities.leadId })
    .from(leadActivities)
    .where(eq(leadActivities.id, activityId));
  const activity = rows[0];
  if (!activity) return;
  await requireLeadAccess(activity.leadId);

  await db
    .update(leadActivities)
    .set({ completedAt: new Date() })
    .where(eq(leadActivities.id, activityId));
  revalidatePath(`/admin/leads/${activity.leadId}`);
  revalidatePath("/admin");
  revalidatePath("/admin/tareas");
}

// ---- Archivos ----

// La subida de archivos vive en app/api/admin/lead-upload (route handler), que
// sube por el servidor manteniendo el blob privado sin el límite de los Server Actions.

const deleteFileSchema = z.object({ fileId: z.string().uuid(), leadId: z.string().uuid() });

export async function deleteLeadFile(fileId: string, leadId: string) {
  const { user: me } = await requireLeadAccess(leadId);
  const parsed = deleteFileSchema.safeParse({ fileId, leadId });
  if (!parsed.success) throw new Error("Datos inválidos. Revisa los campos.");

  const rows = await db
    .select()
    .from(leadFiles)
    .where(and(eq(leadFiles.id, fileId), eq(leadFiles.leadId, leadId)));
  const f = rows[0];
  if (f) {
    try {
      await del(f.url);
    } catch {
      /* el blob pudo borrarse antes */
    }
    await db.delete(leadFiles).where(eq(leadFiles.id, fileId));
    await logEvent(leadId, me.id, "file", `Archivo eliminado: ${f.name}`);
  }
  revalidatePath(`/admin/leads/${leadId}`);
}

// ---- Eliminar lead (solo admin) ----

export async function deleteLead(id: string) {
  await requireAdmin();
  // Borra los blobs antes; comentarios, eventos y filas de archivos caen por cascade.
  const files = await db
    .select({ url: leadFiles.url })
    .from(leadFiles)
    .where(eq(leadFiles.leadId, id));
  for (const f of files) {
    try {
      await del(f.url);
    } catch {
      /* el blob pudo borrarse antes */
    }
  }
  await db.delete(leads).where(eq(leads.id, id));
  revalidatePath("/admin/leads");
  revalidatePath("/admin/leads/kanban");
  revalidatePath("/admin");
  redirect("/admin/leads");
}
