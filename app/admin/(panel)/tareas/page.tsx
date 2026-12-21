import Link from "next/link";
import { redirect } from "next/navigation";
import { and, asc, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import { CalendarCheck, Mail, Phone } from "lucide-react";
import { db } from "@/lib/db";
import { leadActivities, leads, users } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { canViewAllLeads, isReadOnly } from "@/lib/crm-permissions";
import { ACTIVITY_TYPE_LABELS, STATUS_LABELS, STATUS_META } from "@/lib/crm-status";
import { canalOf, paginaNombre } from "@/lib/lead-canal";
import { fmtDate } from "@/lib/crm-format";
import { fmtTel } from "@/components/crm/ConversationView";
import { CompleteTaskButton } from "@/components/crm/CompleteTaskButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mis tareas · Admin Mizar", robots: { index: false, follow: false } };

const TZ = "America/Tijuana";
/** Día calendario en Tijuana, como AAAA-MM-DD (se compara como texto). */
const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const hora = (d: Date) => d.toLocaleTimeString("es-MX", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const fechaCorta = (d: Date) =>
  d.toLocaleDateString("es-MX", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });

type Grupo = "vencidas" | "hoy" | "manana" | "semana" | "despues" | "sinfecha";
const GRUPOS: { key: Grupo; label: string }[] = [
  { key: "vencidas", label: "Vencidas" },
  { key: "hoy", label: "Hoy" },
  { key: "manana", label: "Mañana" },
  { key: "semana", label: "Próximos 7 días" },
  { key: "despues", label: "Más adelante" },
  { key: "sinfecha", label: "Sin fecha" },
];

export default async function Tareas({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  const sp = await searchParams;
  const puedeVerTodo = canViewAllLeads(me.role);
  const equipo = puedeVerTodo && sp.ver === "equipo";

  // Mías: las de mis leads y las que yo programé. Equipo (solo quien ve todos los leads): todas.
  const filtros: SQL[] = [isNull(leadActivities.completedAt)];
  if (!equipo) {
    const mias = or(eq(leads.assignedTo, me.id), eq(leadActivities.createdBy, me.id));
    if (mias) filtros.push(mias);
  }

  const rows = await db
    .select({
      id: leadActivities.id,
      type: leadActivities.type,
      note: leadActivities.note,
      dueAt: leadActivities.dueAt,
      leadId: leads.id,
      leadName: leads.name,
      leadPhone: leads.phone,
      leadEmail: leads.email,
      leadStatus: leads.status,
      leadSource: leads.source,
      leadCreatedAt: leads.createdAt,
      qual: leads.qualification,
      utmSource: leads.utmSource,
      utmCampaign: leads.utmCampaign,
      // Página del sitio donde se generó (queda en el primer evento del lead: "... en /ruta").
      pagina: sql<string | null>`(select substring(e.detail from ' en (/[^ ]*)$') from lead_events e where e.lead_id = ${leads.id} and e.detail like 'Lead creado%' order by e.created_at asc limit 1)`,
      // Última nota escrita a mano (no la transcripción del chat), para recordar en qué quedó.
      ultimaNota: sql<string | null>`(select c.body from lead_comments c where c.lead_id = ${leads.id} and c.body not like 'Conversación con el asistente:%' order by c.created_at desc limit 1)`,
      responsable: users.name,
    })
    .from(leadActivities)
    .innerJoin(leads, eq(leadActivities.leadId, leads.id))
    .leftJoin(users, eq(leads.assignedTo, users.id))
    .where(and(...filtros))
    .orderBy(sql`${leadActivities.dueAt} asc nulls last`, asc(leadActivities.createdAt))
    .limit(300);

  const ahora = new Date();
  const hoy = dia(ahora);
  const manana = dia(new Date(ahora.getTime() + 86_400_000));
  const en7 = dia(new Date(ahora.getTime() + 7 * 86_400_000));
  const grupoDe = (d: Date | null): Grupo => {
    if (!d) return "sinfecha";
    if (d.getTime() < ahora.getTime()) return "vencidas";
    const k = dia(d);
    return k === hoy ? "hoy" : k === manana ? "manana" : k <= en7 ? "semana" : "despues";
  };
  const porGrupo = new Map<Grupo, typeof rows>();
  for (const r of rows) {
    const g = grupoDe(r.dueAt);
    porGrupo.set(g, [...(porGrupo.get(g) ?? []), r]);
  }
  const soloLectura = isReadOnly(me.role);
  const tab = (on: boolean) =>
    `inline-flex h-10 items-center rounded-lg border-2 px-3.5 text-[13px] font-semibold lg:h-9 ${
      on ? "border-navy bg-navy text-white" : "border-navy/20 bg-white text-ink hover:text-navy"
    }`;

  return (
    <main className="container-v py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-navy sm:text-[1.7rem]">
          {equipo ? "Tareas del equipo" : "Mis tareas"}
        </h1>
        {puedeVerTodo && (
          <div className="flex gap-1.5">
            <Link href="/admin/tareas" className={tab(!equipo)}>Mías</Link>
            <Link href="/admin/tareas?ver=equipo" className={tab(equipo)}>Todo el equipo</Link>
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-navy/25 bg-white px-6 py-14 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand">
            <CalendarCheck className="size-5" strokeWidth={1.5} />
          </span>
          <p className="mt-4 font-display text-[15px] font-semibold text-navy">No tienes tareas pendientes</p>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink">
            Las llamadas, reuniones, visitas y tareas se programan desde la ficha de cada lead y aparecen aquí.
          </p>
          <Link href="/admin/leads" className="mt-4 text-[13px] font-semibold text-navy underline underline-offset-2">Ir a Leads</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {GRUPOS.filter((g) => porGrupo.has(g.key)).map((g) => {
            const items = porGrupo.get(g.key)!;
            const venc = g.key === "vencidas";
            return (
              <section key={g.key} className="overflow-hidden rounded-2xl border-2 border-navy/25 bg-white">
                <h2 className={`flex items-center gap-2 border-b-2 border-navy/20 px-4 py-2.5 font-display text-[14px] font-semibold ${venc ? "bg-[#be123c] text-white" : "bg-surface text-navy"}`}>
                  {g.label}
                  <span className={`tabular-nums ${venc ? "text-white/80" : "text-ink"}`}>{items.length}</span>
                </h2>
                <ul>
                  {items.map((t) => {
                    const tel = (t.leadPhone ?? "").replace(/\D/g, "");
                    return (
                      <li key={t.id} className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-navy/15 px-4 py-3 last:border-b-0">
                        <div className="w-full shrink-0 text-[13px] tabular-nums sm:w-44">
                          {t.dueAt ? (
                            <>
                              <p className={`font-semibold ${venc ? "text-[#be123c]" : "text-navy"}`}>{hora(t.dueAt)}</p>
                              {g.key !== "hoy" && g.key !== "manana" && <p className="text-ink first-letter:uppercase">{fechaCorta(t.dueAt)}</p>}
                            </>
                          ) : (
                            <p className="text-ink">Sin fecha</p>
                          )}
                          {!soloLectura && (
                            <div className="mt-2 hidden sm:block">
                              <CompleteTaskButton id={t.id} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-[12rem] flex-1">
                          <p className="text-[14.5px] text-navy">
                            <span className="font-semibold">{ACTIVITY_TYPE_LABELS[t.type]}</span>
                            {" · "}
                            <Link href={`/admin/leads/${t.leadId}`} className="font-semibold underline underline-offset-2">
                              {t.leadName ?? "Lead sin nombre"}
                            </Link>
                          </p>
                          {t.note && <p className="mt-0.5 text-[13.5px] leading-snug text-navy">{t.note}</p>}
                          {/* Resumen del lead, para recordarlo sin abrir su ficha. */}
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink">
                            <span className="rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold text-white" style={{ background: STATUS_META[t.leadStatus].color }}>
                              {STATUS_LABELS[t.leadStatus]}
                            </span>
                            <span>
                              {[
                                t.qual?.interes && `Busca: ${t.qual.interes}`,
                                t.qual?.propiedad,
                                t.qual?.ubicacion,
                                t.qual?.presupuesto && `Presupuesto: ${t.qual.presupuesto}`,
                                t.qual?.perfil,
(() => {
                                  const canal = canalOf({ source: t.leadSource, utmSource: t.utmSource, utmCampaign: t.utmCampaign });
                                  const pag = paginaNombre(t.pagina);
                                  const fecha = t.leadCreatedAt ? ` el ${fmtDate(t.leadCreatedAt)}` : "";
                                  if (pag) return `Llegó desde la página ${pag}${canal !== "Directo" ? ` (${canal})` : ""}${fecha}`;
                                  return `Llegó por ${canal}${fecha}`;
                                })(),
                                tel && fmtTel(tel),
                                t.leadEmail,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </div>
                          {(t.ultimaNota || t.qual?.resumen || t.qual?.mensaje) && (
                            <p className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-ink">
                              <span className="font-semibold text-navy">{t.ultimaNota ? "Última nota: " : "Del lead: "}</span>
                              {t.ultimaNota || t.qual?.resumen || t.qual?.mensaje}
                            </p>
                          )}
                          {equipo && <p className="mt-0.5 text-[12.5px] text-ink">Responsable: {t.responsable ?? "Sin asignar"}</p>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {tel.length >= 10 && (
                            <>
                              <a href={`tel:${tel}`} className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3 text-[13px] font-semibold text-navy hover:border-navy/50 sm:h-9">
                                <Phone className="size-3.5" /> Llamar
                              </a>
                              <a
                                href={`https://wa.me/${tel.length === 10 ? `52${tel}` : tel}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-10 items-center rounded-lg bg-[#128C4B] px-3 text-[13px] font-semibold text-white hover:bg-[#0f7a41] sm:h-9"
                              >
                                Enviar WhatsApp
                              </a>
                            </>
                          )}
                          {t.leadEmail && (
                            // Abre Gmail completo (bandeja incluida) con un borrador nuevo dirigido al lead.
                            <a
                              href={`https://mail.google.com/mail/?fs=1&tf=cm&to=${encodeURIComponent(t.leadEmail)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold sm:h-9 ${
                                t.type === "correo_enviado" ? "bg-navy text-white hover:bg-navy/90" : "border-2 border-navy/25 bg-white text-navy hover:border-navy/50"
                              }`}
                            >
                              <Mail className="size-3.5" /> Enviar correo
                            </a>
                          )}
                          {!soloLectura && (
                            <span className="sm:hidden">
                              <CompleteTaskButton id={t.id} />
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
