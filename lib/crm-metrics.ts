import { and, count, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { db } from "./db";
import {
  leadComments,
  leadEvents,
  leads,
  users,
  type LeadSource,
  type LeadStatus,
  type UserRole,
} from "./schema";
import { canalSql } from "./lead-channel";
import { canViewAllLeads } from "./crm-permissions";
import { STATUS_ORDER } from "./crm-status";

export type DashboardFilters = { from?: Date; to?: Date; owner?: string; source?: string };

export type DashboardMetrics = {
  totals: {
    leads: number;
    won: number;
    lost: number;
    conversionRate: number;
    pipelineValue: number;
    wonValue: number;
    avgDaysToClose: number | null;
    // Pipeline abierto ponderado por probabilidad de etapa (forecast).
    weightedPipeline: number;
    // Ticket promedio de los tratos ganados en el periodo.
    avgWonTicket: number | null;
    // Oportunidades abiertas sin actividad en los últimos 7 días.
    stalledOpen: number;
    // Valor de los tratos perdidos en el periodo.
    lostValue: number;
  };
  funnel: { status: LeadStatus; count: number; value: number }[];
  bySource: { source: string; count: number }[];
  byInteres: { label: string; count: number }[];
  byAgent: {
    id: string | null;
    name: string;
    leads: number;
    won: number;
    conversionRate: number;
    value: number;
  }[];
  trend: { label: string; leads: number; won: number }[];
};

// Lunes de la semana que contiene `d` (la semana de Postgres arranca en lunes).
function mondayOf(d: Date): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = m.getDay(); // 0 = domingo .. 6 = sábado
  const diff = day === 0 ? -6 : 1 - day;
  m.setDate(m.getDate() + diff);
  return m;
}

function isoDay(d: Date): string {
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const da = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${da}`;
}

const weekLabelFmt = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" });

export async function getDashboardMetrics(
  viewer: { id: string; role: UserRole },
  filters: DashboardFilters = {}
): Promise<DashboardMetrics> {
  const { from, to, owner, source } = filters;

  // Filtros base que aplican a todas las métricas: scope de seguridad + owner + source.
  const base: SQL[] = [];
  if (!canViewAllLeads(viewer.role)) base.push(eq(leads.assignedTo, viewer.id));
  if (owner) base.push(eq(leads.assignedTo, owner));
  if (source?.startsWith("canal:")) base.push(sql`${canalSql} = ${source.slice(6)}`);
  else if (source) base.push(eq(leads.source, source as LeadSource));

  // Rango por fecha de creación.
  const createdRange: SQL[] = [];
  if (from) createdRange.push(gte(leads.createdAt, from));
  if (to) createdRange.push(lte(leads.createdAt, to));

  // Rango por fecha de cierre.
  const closedRange: SQL[] = [];
  if (from) closedRange.push(gte(leads.closedAt, from));
  if (to) closedRange.push(lte(leads.closedAt, to));

  const createdWhere = and(...base, ...createdRange);

  // ---- total de leads creados en el rango ----
  const leadsCountRow = await db.select({ c: count() }).from(leads).where(createdWhere);
  const leadsCreated = leadsCountRow[0]?.c ?? 0;

  // ---- ganados / perdidos / valor ganado / días al cierre (por closedAt) ----
  const closedAgg = await db
    .select({
      status: leads.status,
      c: count(),
      value: sql<number>`coalesce(sum(${leads.valueAmount}), 0)`,
      avgValue: sql<number | null>`avg(${leads.valueAmount})`,
      avgDays: sql<number | null>`avg(extract(epoch from (${leads.closedAt} - ${leads.createdAt})) / 86400)`,
    })
    .from(leads)
    .where(and(...base, ...closedRange))
    .groupBy(leads.status);

  let won = 0;
  let lost = 0;
  let wonValue = 0;
  let lostValue = 0;
  let avgWonTicket: number | null = null;
  let avgDaysToClose: number | null = null;
  for (const r of closedAgg) {
    if (r.status === "won") {
      won = r.c;
      wonValue = Number(r.value);
      avgWonTicket = r.avgValue === null ? null : Number(r.avgValue);
      avgDaysToClose = r.avgDays === null ? null : Number(r.avgDays);
    } else if (r.status === "lost") {
      lost = r.c;
      lostValue = Number(r.value);
    }
  }
  const conversionRate = won + lost > 0 ? won / (won + lost) : 0;

  // ---- pipeline: snapshot ACTUAL (status abiertos), ignora el rango a propósito ----
  // Además del valor crudo, la versión ponderada por probabilidad de etapa.
  const openStatus = sql`${leads.status} in ('new','contacted','following_up','proposal')`;
  const pipelineRow = await db
    .select({
      value: sql<number>`coalesce(sum(${leads.valueAmount}), 0)`,
      weighted: sql<number>`coalesce(sum(${leads.valueAmount} * case ${leads.status}
        when 'new' then 0.10
        when 'contacted' then 0.25
        when 'following_up' then 0.50
        when 'proposal' then 0.75
        else 0 end), 0)`,
    })
    .from(leads)
    .where(and(...base, openStatus));
  const pipelineValue = Number(pipelineRow[0]?.value ?? 0);
  const weightedPipeline = Number(pipelineRow[0]?.weighted ?? 0);

  // ---- oportunidades estancadas: abiertas sin actividad en 7 días ----
  // Actividad = lo más reciente entre el propio lead, su bitácora y sus comentarios.
  const stalledRow = await db
    .select({ c: count() })
    .from(leads)
    .where(
      and(
        ...base,
        openStatus,
        sql`greatest(
          coalesce(${leads.updatedAt}, ${leads.createdAt}),
          (select max(${leadEvents.createdAt}) from ${leadEvents} where ${leadEvents.leadId} = ${leads.id}),
          (select max(${leadComments.createdAt}) from ${leadComments} where ${leadComments.leadId} = ${leads.id})
        ) < now() - interval '7 days'`
      )
    );
  const stalledOpen = stalledRow[0]?.c ?? 0;

  // ---- funnel: count + valor por status (creados en el rango), todos los status ----
  const funnelRows = await db
    .select({
      status: leads.status,
      c: count(),
      value: sql<number>`coalesce(sum(${leads.valueAmount}), 0)`,
    })
    .from(leads)
    .where(createdWhere)
    .groupBy(leads.status);
  const funnelMap = new Map(funnelRows.map((r) => [r.status, r]));
  const funnel = STATUS_ORDER.map((status) => {
    const r = funnelMap.get(status);
    return { status, count: r?.c ?? 0, value: Number(r?.value ?? 0) };
  });

  // ---- por origen (creados en el rango) ----
  // Por canal de marketing (TikTok, Meta, lonas...), que es lo que mira el equipo.
  const sourceRows = await db
    .select({ source: canalSql, c: count() })
    .from(leads)
    .where(createdWhere)
    .groupBy(canalSql)
    .orderBy(desc(count()));
  const bySource = sourceRows.map((r) => ({ source: r.source, count: r.c }));

  // ---- por interés declarado (qualification->>'interes') ----
  const interesExpr = sql<string>`coalesce(nullif(${leads.qualification} ->> 'interes', ''), 'Sin especificar')`;
  const interesRows = await db
    .select({ label: interesExpr, c: count() })
    .from(leads)
    .where(createdWhere)
    .groupBy(interesExpr)
    .orderBy(desc(count()));
  const byInteres = interesRows.map((r) => ({ label: r.label, count: r.c }));

  // ---- por agente ----
  // leads asignados: creados en el rango (createdWhere).
  const agentLeadRows = await db
    .select({
      id: leads.assignedTo,
      name: sql<string | null>`${users.name}`,
      c: count(),
    })
    .from(leads)
    .leftJoin(users, eq(leads.assignedTo, users.id))
    .where(createdWhere)
    .groupBy(leads.assignedTo, users.name);

  // won/lost/valor por agente: cerrados en el rango (closedRange).
  const agentClosedRows = await db
    .select({
      id: leads.assignedTo,
      name: sql<string | null>`${users.name}`,
      status: leads.status,
      c: count(),
      value: sql<number>`coalesce(sum(${leads.valueAmount}), 0)`,
    })
    .from(leads)
    .leftJoin(users, eq(leads.assignedTo, users.id))
    .where(and(...base, ...closedRange))
    .groupBy(leads.assignedTo, users.name, leads.status);

  type AgentAcc = { id: string | null; name: string; leads: number; won: number; lost: number; value: number };
  const agents = new Map<string, AgentAcc>();
  const keyOf = (id: string | null) => id ?? "__unassigned__";
  const getAgent = (id: string | null, name: string | null): AgentAcc => {
    const k = keyOf(id);
    let a = agents.get(k);
    if (!a) {
      a = { id, name: id ? name ?? "" : "Sin asignar", leads: 0, won: 0, lost: 0, value: 0 };
      agents.set(k, a);
    }
    return a;
  };
  for (const r of agentLeadRows) getAgent(r.id, r.name).leads = r.c;
  for (const r of agentClosedRows) {
    const a = getAgent(r.id, r.name);
    if (a.name === "" && r.name) a.name = r.name;
    if (r.status === "won") {
      a.won = r.c;
      a.value = Number(r.value);
    } else if (r.status === "lost") {
      a.lost = r.c;
    }
  }
  const byAgent = [...agents.values()].map((a) => ({
    id: a.id,
    name: a.name,
    leads: a.leads,
    won: a.won,
    conversionRate: a.won + a.lost > 0 ? a.won / (a.won + a.lost) : 0,
    value: a.value,
  }));

  // ---- tendencia: buckets semanales (lunes) en el rango, leads y ganados por cohorte ----
  const weekExpr = sql<string>`to_char(date_trunc('week', ${leads.createdAt}), 'YYYY-MM-DD')`;
  const weekRows = await db
    .select({
      period: weekExpr,
      leads: count(),
      won: sql<number>`count(*) filter (where ${leads.status} = 'won')`,
    })
    .from(leads)
    .where(createdWhere)
    .groupBy(weekExpr)
    .orderBy(weekExpr);

  const weekMap = new Map(weekRows.map((r) => [r.period, { leads: r.leads, won: Number(r.won) }]));
  const startRaw = from ?? (weekRows[0] ? new Date(`${weekRows[0].period}T00:00:00`) : null);
  const trend: DashboardMetrics["trend"] = [];
  if (startRaw) {
    const cursor = mondayOf(startRaw);
    const end = mondayOf(to ?? new Date());
    // Tope defensivo: a lo más ~3 años de semanas para no iterar sin fin.
    for (let i = 0; i < 160 && cursor <= end; i++) {
      const key = isoDay(cursor);
      const hit = weekMap.get(key);
      trend.push({
        label: weekLabelFmt.format(cursor),
        leads: hit?.leads ?? 0,
        won: hit?.won ?? 0,
      });
      cursor.setDate(cursor.getDate() + 7);
    }
  }

  return {
    totals: {
      leads: leadsCreated,
      won,
      lost,
      conversionRate,
      pipelineValue,
      wonValue,
      avgDaysToClose,
      weightedPipeline,
      avgWonTicket,
      stalledOpen,
      lostValue,
    },
    funnel,
    bySource,
    byInteres,
    byAgent,
    trend,
  };
}
