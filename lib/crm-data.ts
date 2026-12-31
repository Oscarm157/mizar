import { and, asc, count, desc, eq, ilike, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import { leads, leadComments, leadEvents, leadActivities, users, type UserRole } from "./schema";
import { canViewAllLeads } from "./crm-permissions";
import { canalSql } from "./lead-channel";

export type LeadListOptions = {
  search?: string;
  status?: string;
  owner?: string;
  source?: string;
  sort?: "recent" | "name" | "status";
  page?: number;
  pageSize?: number;
};

const DEFAULT_PAGE_SIZE = 25;

function leadFilters(
  viewer: { id: string; role: UserRole },
  opts: LeadListOptions
): SQL[] {
  const filters: SQL[] = [];

  // Scope de visibilidad: el agente solo ve sus leads asignados; admin y viewer ven todo.
  if (!canViewAllLeads(viewer.role)) {
    filters.push(eq(leads.assignedTo, viewer.id));
  }

  const search = opts.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    filters.push(
      or(
        ilike(leads.name, pattern),
        ilike(leads.email, pattern),
        ilike(leads.phone, pattern)
      ) as SQL
    );
  }

  if (opts.status) filters.push(eq(leads.status, opts.status as never));
  if (opts.owner) filters.push(eq(leads.assignedTo, opts.owner));
  if (opts.source?.startsWith("canal:")) {
    const canal = opts.source.slice(6);
    // "Lona" agrupa todas las lonas (Lona 01, Lona 02...).
    filters.push(canal === "Lona" ? sql`${canalSql} like 'Lona%'` : sql`${canalSql} = ${canal}`);
  } else if (opts.source) {
    filters.push(eq(leads.source, opts.source as never));
  }

  return filters;
}

export async function getLeads(
  viewer: { id: string; role: UserRole },
  opts: LeadListOptions = {}
) {
  const filters = leadFilters(viewer, opts);
  const where = filters.length ? and(...filters) : undefined;

  const order =
    opts.sort === "name"
      ? asc(leads.name)
      : opts.sort === "status"
        ? asc(leads.status)
        : desc(leads.createdAt);

  const page = Math.max(1, opts.page ?? 1);
  const pageSize = Math.max(1, opts.pageSize ?? DEFAULT_PAGE_SIZE);

  const rows = await db
    .select()
    .from(leads)
    .where(where)
    .orderBy(order)
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const totalRows = await db.select({ value: count() }).from(leads).where(where);

  return { rows, total: totalRows[0]?.value ?? 0 };
}

export async function getLead(id: string, viewer: { id: string; role: UserRole }) {
  const rows = await db.select().from(leads).where(eq(leads.id, id));
  const lead = rows[0] ?? null;
  if (!lead) return null;
  if (!canViewAllLeads(viewer.role) && lead.assignedTo !== viewer.id) return null;
  return lead;
}

export async function getComments(leadId: string) {
  return db
    .select({
      id: leadComments.id,
      body: leadComments.body,
      createdAt: leadComments.createdAt,
      authorName: users.name,
    })
    .from(leadComments)
    .leftJoin(users, eq(leadComments.userId, users.id))
    .where(eq(leadComments.leadId, leadId))
    .orderBy(desc(leadComments.createdAt));
}

export async function getEvents(leadId: string) {
  return db
    .select({
      id: leadEvents.id,
      kind: leadEvents.kind,
      detail: leadEvents.detail,
      createdAt: leadEvents.createdAt,
      authorName: users.name,
    })
    .from(leadEvents)
    .leftJoin(users, eq(leadEvents.userId, users.id))
    .where(eq(leadEvents.leadId, leadId))
    .orderBy(desc(leadEvents.createdAt));
}

export async function getActivities(leadId: string) {
  return db
    .select({
      id: leadActivities.id,
      type: leadActivities.type,
      note: leadActivities.note,
      dueAt: leadActivities.dueAt,
      completedAt: leadActivities.completedAt,
      createdAt: leadActivities.createdAt,
      authorName: users.name,
    })
    .from(leadActivities)
    .leftJoin(users, eq(leadActivities.createdBy, users.id))
    .where(eq(leadActivities.leadId, leadId))
    .orderBy(desc(leadActivities.createdAt));
}

/**
 * Actividades con fecha programada, pendientes de completar, para el widget del
 * dashboard. Vencidas primero (dueAt más antiguo primero, orden ascendente ya las
 * deja así), luego futuras. Respeta el mismo scope de visibilidad que el resto:
 * el agente solo ve lo suyo, admin y viewer ven todo.
 */
export async function getUpcomingActivities(
  viewer: { id: string; role: UserRole },
  limit = 8
) {
  const filters: SQL[] = [isNotNull(leadActivities.dueAt), isNull(leadActivities.completedAt)];
  if (!canViewAllLeads(viewer.role)) filters.push(eq(leads.assignedTo, viewer.id));

  return db
    .select({
      id: leadActivities.id,
      type: leadActivities.type,
      dueAt: leadActivities.dueAt,
      leadId: leads.id,
      leadName: leads.name,
    })
    .from(leadActivities)
    .innerJoin(leads, eq(leadActivities.leadId, leads.id))
    .where(and(...filters))
    .orderBy(asc(leadActivities.dueAt))
    .limit(limit);
}

/** Tareas con fecha sin completar, de la más atrasada a la más lejana (tablero de leads). */
export async function getPendingTasks(viewer: { id: string; role: UserRole }) {
  const filters: SQL[] = [isNotNull(leadActivities.dueAt), isNull(leadActivities.completedAt)];
  if (!canViewAllLeads(viewer.role)) filters.push(eq(leads.assignedTo, viewer.id));
  return db
    .select({
      leadId: leadActivities.leadId,
      type: leadActivities.type,
      note: leadActivities.note,
      dueAt: leadActivities.dueAt,
    })
    .from(leadActivities)
    .innerJoin(leads, eq(leadActivities.leadId, leads.id))
    .where(and(...filters))
    .orderBy(asc(leadActivities.dueAt));
}

/** Conteo de actividades vencidas (dueAt <= ahora, sin completar), para el badge del sidebar. */
export async function getOverdueActivityCount(viewer: { id: string; role: UserRole }): Promise<number> {
  const filters: SQL[] = [
    isNotNull(leadActivities.dueAt),
    isNull(leadActivities.completedAt),
    lte(leadActivities.dueAt, new Date()),
  ];
  if (!canViewAllLeads(viewer.role)) filters.push(eq(leads.assignedTo, viewer.id));

  const rows = await db
    .select({ c: count() })
    .from(leadActivities)
    .innerJoin(leads, eq(leadActivities.leadId, leads.id))
    .where(and(...filters));
  return rows[0]?.c ?? 0;
}

/** Usuarios activos para los selectores de responsable. El desarrollador no participa en ventas. */
export async function getActiveUsers() {
  return db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(and(eq(users.active, true), eq(users.isDeveloper, false)))
    .orderBy(asc(users.name));
}

/** Todos los usuarios (id + nombre) para resolver el nombre del responsable en la lista. */
export async function getUsersBasic() {
  return db.select({ id: users.id, name: users.name }).from(users).orderBy(asc(users.name));
}
