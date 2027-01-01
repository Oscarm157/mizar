import { PageHeader } from "@/components/crm/PageShell";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { MessagesSquare } from "lucide-react";
import { db } from "@/lib/db";
import { chatSessions, leads } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { fmtDateTime } from "@/lib/crm-format";
import { ChatThread, ConversationInfo, EstadoPill, nombreDe } from "@/components/crm/ConversationView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Conversaciones del bot (IA) · Admin Mizar", robots: { index: false, follow: false } };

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

  const tabsEl = (
    <div className="flex items-center gap-1.5">
      {tabs.map((t) => {
        const on = t.key === ver;
        return (
          <Link
            key={t.key}
            href={href(t.key)}
            scroll={false}
            className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-2 text-[13px] lg:h-9 font-semibold transition-colors ${
              on ? "border-navy bg-navy text-white" : "border-navy/20 bg-white text-ink hover:text-navy"
            }`}
          >
            {t.label}
            <span className={`tabular-nums ${on ? "text-white/75" : "text-ink/70"}`}>{counts[t.key]}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <main className="container-v py-6 lg:flex lg:h-dvh lg:flex-col">
      <PageHeader title="Chats del bot (IA)" description="Conversaciones de los visitantes con Mariana, la asistente virtual del sitio, con o sin datos de contacto." />

      {rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-navy/25 bg-white px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand">
            <MessagesSquare className="size-5" strokeWidth={1.5} />
          </span>
          <p className="mt-4 font-display text-[15px] font-semibold text-navy">
            {ver === "todas" ? "Aún no hay conversaciones" : "No hay conversaciones en esta vista"}
          </p>
          <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink">
            Cada conversación se muestra en esta pantalla desde el primer mensaje del visitante.
          </p>
        </div>
      ) : (
        <div className="grid overflow-hidden rounded-2xl border-2 border-navy/25 bg-white lg:min-h-0 lg:flex-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_280px]">
          {/* Lista */}
          <div className="flex min-h-0 flex-col lg:border-r-2 lg:border-navy/20">
            <div className="border-b-2 border-navy/20 p-2.5">{tabsEl}</div>
            <ul className="min-h-0 flex-1 lg:overflow-y-auto">
              {rows.map(({ s: c, leadName }) => {
                const first = c.messages.find((m) => m.role === "user")?.content ?? "";
                const on = sel?.s.id === c.id;
                const inner = (
                  <>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="truncate font-display text-[14.5px] font-semibold text-navy">{nombreDe(c, leadName)}</span>
                      <span className="shrink-0 text-[12px] tabular-nums text-ink">{fmtDateTime(c.updatedAt).replace(/ \d{4},/, ",")}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[13.5px] text-ink">{first || "Sin mensajes"}</p>
                    <div className="mt-1.5 flex items-center gap-2 text-[12px] text-ink">
                      <EstadoPill s={c} />
                      <span className="tabular-nums">
                        {c.messageCount} {c.messageCount === 1 ? "mensaje" : "mensajes"}
                      </span>
                    </div>
                  </>
                );
                const cls = `block border-l-4 px-3.5 py-3 transition-colors ${
                  on ? "lg:border-l-navy lg:bg-brand-light border-l-transparent" : "border-l-transparent hover:bg-surface"
                }`;
                return (
                  <li key={c.id} className="border-b border-navy/15 last:border-b-0">
                    {/* Celular: abre la conversación en su propia pantalla. Escritorio: la muestra al lado. */}
                    <Link href={`/admin/conversaciones/${c.id}`} className={`${cls} lg:hidden`}>{inner}</Link>
                    <Link href={href(ver, page, c.id)} scroll={false} aria-current={on ? "true" : undefined} className={`${cls} hidden lg:block`}>{inner}</Link>
                  </li>
                );
              })}
            </ul>
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t-2 border-navy/20 px-3.5 py-2 text-[12.5px] text-ink">
                <span>Página {page} de {totalPages}</span>
                <span className="flex gap-2 font-semibold text-navy">
                  {page > 1 && <Link href={href(ver, page - 1)}>Anterior</Link>}
                  {page < totalPages && <Link href={href(ver, page + 1)}>Siguiente</Link>}
                </span>
              </div>
            )}
          </div>

          {/* Conversación abierta (escritorio) */}
          {sel && (
            <>
              <div className="hidden min-h-0 flex-col lg:flex">
                <ChatThread s={sel.s} leadName={sel.leadName} />
                <div className="shrink-0 border-t-2 border-navy/20 xl:hidden">
                  <ConversationInfo s={sel.s} franja />
                </div>
              </div>
              <div className="hidden border-l-2 border-navy/20 xl:block xl:overflow-y-auto">
                <ConversationInfo s={sel.s} />
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
