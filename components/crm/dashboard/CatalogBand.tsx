import Link from "next/link";
import { ArrowRight } from "lucide-react";

export type CatalogGroup = { label: string; count: number };

export function CatalogBand({
  total,
  sections,
}: {
  total: number;
  sections: { title: string; groups: CatalogGroup[] }[];
}) {
  return (
    <div className="panel-card p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-baseline gap-3">
          <span className="font-display text-[40px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-navy">
            {total}
          </span>
          <div>
            <p className="text-[0.8rem] font-semibold text-brand">
              Catálogo
            </p>
            <p className="text-[13px] text-ink">activos publicados</p>
          </div>
        </div>
        <Link
          href="/admin/propiedades"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand transition-colors hover:text-brand-dark"
        >
          Gestionar propiedades
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
        {sections.map((sec) => {
          const max = Math.max(1, ...sec.groups.map((g) => g.count));
          return (
            <div key={sec.title}>
              <p className="mb-2.5 text-[12.5px] font-semibold text-ink">{sec.title}</p>
              <ul className="space-y-3">
                {sec.groups.map((g) => {
                  const pct = total > 0 ? Math.round((g.count / total) * 100) : 0;
                  return (
                    <li key={g.label} className="flex items-center gap-3" title={`${g.label}: ${g.count} (${pct}%)`}>
                      <span className="w-36 shrink-0 text-[13px] font-medium text-navy">{g.label}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(4, (g.count / max) * 100)}%` }} />
                      </div>
                      <span className="w-7 shrink-0 text-right text-[13px] font-semibold tabular-nums text-navy">{g.count}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
