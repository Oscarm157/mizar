import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { MessagesSquare } from "lucide-react";
import { db } from "@/lib/db";
import { chatSessions, leads } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { fmtDateTime } from "@/lib/crm-format";
import { ConversationView } from "@/components/crm/ConversationView";
import { PageHeader } from "@/components/crm/PageShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Conversaciones · Admin Mizar", robots: { index: false, follow: false } };

const PAGE_SIZE = 30;
type Filtro = "todas" | "lead" | "sin";

export default async function Conversaciones({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; page?: string; c?: string }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (me.role !== "admin") redirect("/admin");

  const sp = await searchParams;
  const ver: Filtro = sp.ver === "lead" || sp.ver === "sin" ? sp.ver : "todas";
  const page = Math.max(1, Number(sp.page) || 1);
  const where =
    ver === "lead" ? isNotNull(chatSessions.leadId) : ver === "sin" ? isNull(chatSessions.leadId) : undefined;

  const [rows, [tot]] = await Promise.all([
    db
      .select({ s: chatSessions, leadName: leads.name })
      .from(chatSessions)
      .leftJoin(leads, eq(chatSessions.leadId, leads.id))
      .where(and(where))
      .orderBy(desc(chatSessions.updatedAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({
        todas: sql<number>`count(*)::int`,
        lead: sql<number>`count(${chatSessions.leadId})::int`,
      })
      .from(chatSessions),
  ]);
  // Escritorio: bandeja con la conversación abierta a la derecha (la primera, si no se eligió otra).
  const sel = rows.find((r) => r.s.id === sp.c) ?? rows[0];

  const counts: Record<Filtro, number> = { todas: tot.todas, lead: tot.lead, sin: tot.todas - tot.lead };
  const tabs: { key: Filtro; label: string }[] = [
    { key: "todas", label: "Todas" },
    { key: "lead", label: "Con lead" },
    { key: "sin", label: "Sin lead" },
  ];
  const href = (k: Filtro, p = 1, c?: string) => {
    const q = new URLSearchParams();
    if (c) q.set("c", c);
    if (k !== "todas") q.set("ver", k);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return `/admin/conversaciones${s ? `?${s}` : ""}`;
  };
  const totalPages = Math.max(1, Math.ceil(counts[ver] / PAGE_SIZE));

  return (
    <main className="container-v py-10 sm:py-14">
      <PageHeader
        title="Conversaciones"
        description="Conversaciones de los visitantes con Mariana, la asistente del sitio, hayan dejado sus datos o no."
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {tabs.map((t) => {
          const on = t.key === ver;
          return (
            <Link
              key={t.key}
              href={href(t.key)}
              scroll={false}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                on ? "border-2 border-navy bg-navy text-white" : "border-2 border-line bg-white text-ink hover:text-navy"
              }`}
            >
              {t.label}
              <span className={`text-[12.5px] tabular-nums ${on ? "text-white/70" : "text-ink/60"}`}>{counts[t.key]}</span>
            </Link>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand">
            <MessagesSquare className="size-5" strokeWidth={1.5} />
          </span>
          <p className="mt-4 font-display text-[15px] font-semibold text-navy">Aún no hay conversaciones</p>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink">
            Aquí aparecerá cada conversación desde el primer mensaje del visitante.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
          <ul className="overflow-hidden rounded-2xl border-2 border-line bg-white lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto">
            {rows.map(({ s: c, leadName }) => {
              const first = c.messages.find((m) => m.role === "user")?.content ?? "";
              const medio = c.contact?.phone || c.contact?.email;
              const dato = medio || c.contact?.name;
              const on = sel?.s.id === c.id;
              const inner = (
                <>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-display text-[15px] font-semibold text-navy">
                      {leadName ?? c.contact?.name ?? medio ?? "Visitante sin datos"}
                    </span>
                    <span className="shrink-0 text-[12.5px] tabular-nums text-ink">{fmtDateTime(c.updatedAt).replace(/ \d{4},/, ",")}</span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-ink">{first || "Sin mensajes"}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink">
                    {c.leadId ? (
                      <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-semibold text-emerald-700">Lead registrado</span>
                    ) : dato ? (
                      <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700">
                        {!c.contact?.name ? "Falta el nombre" : medio ? "Sin lead" : "Falta el contacto"}
                      </span>
                    ) : (
                      <span className="rounded-md bg-surface px-1.5 py-0.5 font-medium">No dejó datos</span>
                    )}
                    <span className="tabular-nums">
                      {c.messageCount} {c.messageCount === 1 ? "mensaje" : "mensajes"}
                    </span>
                  </div>
                </>
              );
              const cls = `block px-4 py-3 transition-colors ${
                on ? "lg:border-l-4 lg:border-l-accent lg:bg-brand-light lg:pl-3" : "hover:bg-surface"
              }`;
              return (
                <li key={c.id} className="border-b-2 border-line last:border-b-0">
                  {/* Celular: abre la conversación en su propia pantalla. Escritorio: la muestra al lado. */}
                  <Link href={`/admin/conversaciones/${c.id}`} className={`${cls} lg:hidden`}>{inner}</Link>
                  <Link href={href(ver, page, c.id)} scroll={false} aria-current={on ? "true" : undefined} className={`${cls} hidden lg:block`}>{inner}</Link>
                </li>
              );
            })}
          </ul>
          {sel && (
            <div className="hidden lg:block">
              <ConversationView s={sel.s} />
            </div>
          )}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-[13px] text-ink">
          <span>
            Página {page} de {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href(ver, page - 1)} className="rounded-lg border-2 border-line bg-white px-4 py-2.5 font-medium hover:text-navy">
                Anterior
              </Link>
            )}
            {page < totalPages && (
              <Link href={href(ver, page + 1)} className="rounded-lg border-2 border-line bg-white px-4 py-2.5 font-medium hover:text-navy">
                Siguiente
              </Link>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
