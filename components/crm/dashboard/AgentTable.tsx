"use client";

import { motion, useReducedMotion } from "motion/react";
import type { DashboardMetrics } from "@/lib/crm-metrics";
import { OwnerChip } from "@/components/crm/status";
import { fmtMoney } from "./format";

const th = "px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-ink";
const td = "px-4 py-3 align-middle";

export function AgentTable({ byAgent }: { byAgent: DashboardMetrics["byAgent"] }) {
  const reduce = useReducedMotion();
  // Más leads primero; los sin actividad quedan al final.
  const rows = [...byAgent].sort((a, b) => b.leads - a.leads || b.value - a.value);
  const maxLeads = Math.max(1, ...rows.map((r) => r.leads));

  return (
    <div className="panel-card overflow-hidden">
      <div className="p-5 pb-4">
        <h2 className="font-display text-[15px] font-semibold text-navy">Por agente</h2>
        <p className="mt-1 text-[12px] text-ink">Leads asignados y cierres del periodo</p>
      </div>

      {rows.length === 0 ? (
        <p className="px-5 pb-6 text-[13px] text-ink">Sin datos en este periodo.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-[560px] w-full border-collapse">
            <thead className="border-y border-line bg-surface">
              <tr>
                <th className={th}>Agente</th>
                <th className={th} style={{ width: "26%" }}>
                  Leads
                </th>
                <th className={`${th} text-right`}>Ganado</th>
                <th className={`${th} text-right`}>Conversión</th>
                <th className={`${th} text-right`}>Valor</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a, i) => {
                const share = (a.leads / maxLeads) * 100;
                const lead = i === 0 && a.leads > 0;
                return (
                  <motion.tr
                    key={a.id ?? "unassigned"}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: i * 0.035 }}
                    className="border-b border-line last:border-0"
                  >
                    <td className={td}>
                      <OwnerChip name={a.name} id={a.id ?? a.name} />
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 shrink-0 text-[13px] font-medium tabular-nums text-navy">
                          {a.leads}
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-track">
                          <motion.div
                            className={`h-full rounded-full ${lead ? "bg-brand" : "bg-bar-muted"}`}
                            style={{ width: `${Math.max(3, share)}%`, transformOrigin: "left center" }}
                            initial={{ scaleX: reduce ? 1 : 0 }}
                            animate={{ scaleX: 1 }}
                            transition={
                              reduce
                                ? { duration: 0 }
                                : { duration: 0.6, delay: 0.1 + i * 0.035, ease: [0.16, 1, 0.3, 1] }
                            }
                          />
                        </div>
                      </div>
                    </td>
                    <td className={`${td} text-right text-[13px] tabular-nums text-navy/80`}>{a.won}</td>
                    <td className={`${td} text-right text-[13px] tabular-nums text-navy/80`}>
                      {a.conversionRate === 0 && a.won === 0
                        ? "–"
                        : `${Math.round(a.conversionRate * 100)}%`}
                    </td>
                    <td
                      className={`${td} text-right text-[13px] font-medium tabular-nums ${
                        a.value > 0 ? "text-brand-dark" : "text-ink"
                      }`}
                    >
                      {a.value > 0 ? fmtMoney(a.value) : "–"}
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
