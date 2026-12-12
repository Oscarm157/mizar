import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox, ArrowUpRight } from "lucide-react";
import { getLeads, getUsersBasic, getActiveUsers } from "@/lib/crm-data";
import { getCurrentUser } from "@/lib/crm-session";
import { canViewAllLeads, isReadOnly } from "@/lib/crm-permissions";
import { STATUS_LABELS, STATUS_ORDER } from "@/lib/crm-status";
import { fmtDate } from "@/lib/crm-format";
import type { LeadStatus } from "@/lib/schema";
import { StatusBadge, SourceBadge, OwnerChip, initials } from "@/components/crm/status";
import { canalOf } from "@/lib/lead-channel";
import { NewLeadModal } from "@/components/crm/NewLeadModal";
import { LeadFilters } from "@/components/crm/LeadFilters";
import { PageHeader } from "@/components/crm/PageShell";

export const dynamic = "force-dynamic";
export const metadata = { title: "Leads · Admin Mizar", robots: { index: false, follow: false } };

const PAGE_SIZE = 25;
type SortKey = "recent" | "name" | "status";

export default async function LeadsList({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    search?: string;
    owner?: string;
    source?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  const viewer = { id: me.id, role: me.role };
  const canSeeAll = canViewAllLeads(me.role);
  const readOnly = isReadOnly(me.role);

  const status = STATUS_ORDER.includes(sp.status as LeadStatus)
    ? (sp.status as LeadStatus)
    : undefined;
  const sort = (["recent", "name", "status"].includes(sp.sort ?? "") ? sp.sort : "recent") as SortKey;
  const page = Math.max(1, Number(sp.page) || 1);

  const opts = {
    search: sp.search?.trim() || undefined,
    status,
    owner: sp.owner || undefined,
    source: sp.source || undefined,
    sort,
    page,
    pageSize: PAGE_SIZE,
  };

  const [{ rows: leads, total }, usersList, activeUsers] = await Promise.all([
    getLeads(viewer, opts),
    getUsersBasic(),
    getActiveUsers(),
  ]);
  const userMap = new Map(usersList.map((u) => [u.id, u]));

  // Conteos por tab: una consulta por status bajo los filtros activos (sin status).
  const countOpts = { ...opts, status: undefined, page: 1, pageSize: 1 };
  const [allCount, ...statusCounts] = await Promise.all([
    getLeads(viewer, countOpts).then((r) => r.total),
    ...STATUS_ORDER.map((s) =>
      getLeads(viewer, { ...countOpts, status: s }).then((r) => r.total)
    ),
  ]);
  const counts: Record<string, number> = { all: allCount };
  STATUS_ORDER.forEach((s, i) => (counts[s] = statusCounts[i]));

  const active = (status ?? "all") as "all" | LeadStatus;
  const tabs: { key: "all" | LeadStatus; label: string }[] = [
    { key: "all", label: "Todos" },
    ...STATUS_ORDER.map((s) => ({ key: s, label: STATUS_LABELS[s] })),
  ];

  const buildHref = (over: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      search: opts.search,
      status,
      owner: opts.owner,
      source: opts.source,
      sort: sort !== "recent" ? sort : undefined,
      ...over,
    };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/admin/leads?${s}` : "/admin/leads";
  };

  const tabHref = (key: "all" | LeadStatus) =>
    buildHref({ status: key === "all" ? undefined : key, page: undefined });

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(page * PAGE_SIZE, total);
  const filtered = Boolean(opts.search || opts.owner || opts.source || status);

  return (
    <main className="container-v py-10 sm:py-14">
      <PageHeader
        eyebrow="Comercial"
        title="Leads"
        description={
          <span className="flex items-center gap-2">
            <span>
              <span className="font-semibold tabular-nums text-navy">{total}</span>{" "}
              {total === 1 ? "lead" : "leads"}
            </span>
            {readOnly && (
              <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-ink">
                Solo lectura
              </span>
            )}
          </span>
        }
        actions={!readOnly ? <NewLeadModal /> : undefined}
      />

      <LeadFilters owners={activeUsers} showOwner={canSeeAll} />

      <div className="mt-5 flex flex-wrap items-center gap-1.5">
        {tabs.map((t) => {
          const on = t.key === active;
          return (
            <Link
              key={t.key}
              href={tabHref(t.key)}
              scroll={false}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                on ? "bg-navy text-white" : "border border-line bg-white text-ink hover:text-navy"
              }`}
            >
              {t.label}
              <span className={`text-[11.5px] tabular-nums ${on ? "text-white/70" : "text-ink/60"}`}>
                {counts[t.key]}
              </span>
            </Link>
          );
        })}
      </div>

      {leads.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-line bg-white px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-brand-light text-brand">
            <Inbox className="size-5" strokeWidth={1.5} />
          </span>
          <p className="mt-4 font-display text-[15px] font-semibold text-navy">
            {filtered ? "Sin coincidencias" : "Aún no hay leads"}
          </p>
          <p className="mt-1.5 max-w-xs text-[13px] leading-relaxed text-ink">
            {filtered
              ? "Quita la búsqueda o los filtros para ampliar los resultados."
              : "Los leads del formulario del sitio aparecen aquí, junto con los que agregues."}
          </p>
        </div>
      ) : (
        <>
          {/* Móvil: tarjetas apiladas */}
          <ul className="mt-4 space-y-2.5 sm:hidden">
            {leads.map((lead) => {
              const owner = lead.assignedTo ? userMap.get(lead.assignedTo) : null;
              return (
                <li key={lead.id}>
                  <Link
                    href={`/admin/leads/${lead.id}`}
                    className="block rounded-2xl border border-line bg-white p-4 transition-colors active:bg-surface"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-display text-[15px] font-semibold text-navy">
                        {lead.name ?? "Sin nombre"}
                      </span>
                      <StatusBadge status={lead.status} />
                    </div>
                    <div className="mt-1 flex flex-col gap-0.5 text-[12.5px] text-ink">
                      {lead.email && <span className="break-all">{lead.email}</span>}
                      {lead.phone && <span className="tabular-nums">{lead.phone}</span>}
                    </div>
                    <div className="mt-3 flex items-center gap-3 border-t border-line pt-2.5">
                      <SourceBadge source={lead.source} canal={canalOf(lead)} />
                      {owner ? (
                        <OwnerChip name={owner.name} />
                      ) : (
                        <span className="text-[12px] text-ink/60">Sin asignar</span>
                      )}
                      <span className="ml-auto text-[12px] tabular-nums text-ink/70">
                        {fmtDate(lead.createdAt)}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Escritorio: tabla */}
          <div className="mt-4 hidden overflow-hidden rounded-2xl border border-line sm:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-line bg-surface">
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Lead
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Contacto
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Origen
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Responsable
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-ink">
                      Recibido
                    </th>
                    <th className="w-8 px-4 py-3" aria-hidden />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {leads.map((lead) => {
                    const owner = lead.assignedTo ? userMap.get(lead.assignedTo) : null;
                    return (
                      <tr
                        key={lead.id}
                        className="group relative cursor-pointer bg-white transition-colors hover:bg-surface"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/leads/${lead.id}`}
                            className="flex items-center gap-2.5 before:absolute before:inset-0 before:content-['']"
                          >
                            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-light text-[11px] font-semibold text-brand">
                              {initials(lead.name)}
                            </span>
                            <span className="text-[14px] font-semibold text-navy transition-colors group-hover:text-brand">
                              {lead.name ?? "Sin nombre"}
                            </span>
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-[12.5px] text-ink">
                          <div className="flex flex-col leading-tight">
                            {lead.email && <span className="truncate">{lead.email}</span>}
                            {lead.phone && <span className="tabular-nums">{lead.phone}</span>}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <SourceBadge source={lead.source} canal={canalOf(lead)} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {owner ? (
                            <OwnerChip name={owner.name} />
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[12.5px] text-ink/60">
                              <span className="size-1.5 rounded-full bg-line" />
                              Sin asignar
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={lead.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-[12px] tabular-nums text-ink/70">
                          {fmtDate(lead.createdAt)}
                        </td>
                        <td className="w-8 px-4 py-3 text-right">
                          <ArrowUpRight className="ml-auto size-3.5 text-ink/40 opacity-0 transition-opacity group-hover:opacity-100" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Paginación */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[12.5px] tabular-nums text-ink">
              {firstShown}–{lastShown} de {total}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                {page > 1 ? (
                  <Link
                    href={buildHref({ page: String(page - 1) })}
                    scroll={false}
                    className="rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-navy transition-colors hover:bg-surface"
                  >
                    Anterior
                  </Link>
                ) : (
                  <span className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink/40">
                    Anterior
                  </span>
                )}
                <span className="px-1.5 text-[12.5px] tabular-nums text-ink">
                  {page} / {totalPages}
                </span>
                {page < totalPages ? (
                  <Link
                    href={buildHref({ page: String(page + 1) })}
                    scroll={false}
                    className="rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-navy transition-colors hover:bg-surface"
                  >
                    Siguiente
                  </Link>
                ) : (
                  <span className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink/40">
                    Siguiente
                  </span>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </main>
  );
}
