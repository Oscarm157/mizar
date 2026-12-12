import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import { fmtDateTime } from "@/lib/crm-format";
import { ACTIVITY_TYPE_LABELS } from "@/lib/crm-status";
import type { ActivityType } from "@/lib/schema";

export type UpcomingActivityRow = {
  id: string;
  type: ActivityType;
  // La query solo trae filas con dueAt no nulo; el tipo queda opcional porque
  // drizzle no puede narrarlo estáticamente a partir del filtro isNotNull().
  dueAt: Date | string | null;
  leadId: string;
  leadName: string | null;
};

/** Widget del dashboard: próximas actividades programadas, vencidas primero. */
export function UpcomingActivities({ items, now }: { items: UpcomingActivityRow[]; now: number }) {

  return (
    <div className="panel-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-navy">Próximas actividades</h2>
          <p className="mt-1 text-[12px] text-ink">Llamadas, reuniones, visitas y tareas con fecha</p>
        </div>
        <CalendarClock className="size-4 shrink-0 text-ink/50" strokeWidth={1.75} />
      </div>

      {items.length === 0 ? (
        <p className="mt-5 text-[13px] text-ink">No hay actividades pendientes con fecha.</p>
      ) : (
        <ul className="mt-4 space-y-1">
          {items.map((a) => {
            const overdue = a.dueAt != null && new Date(a.dueAt).getTime() < now;
            return (
              <li key={a.id}>
                <Link
                  href={`/admin/leads/${a.leadId}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-surface"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-medium text-navy">
                      {a.leadName ?? "Sin nombre"}
                    </span>
                    <span className="text-[12px] text-ink">{ACTIVITY_TYPE_LABELS[a.type]}</span>
                  </span>
                  <span
                    className={`shrink-0 text-[12px] tabular-nums ${overdue ? "font-medium text-[#be123c]" : "text-ink"}`}
                  >
                    {fmtDateTime(a.dueAt)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <Link
        href="/admin/leads"
        className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand transition-colors hover:text-brand-dark"
      >
        Ver todos los leads
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
