"use client";

import { motion } from "motion/react";
import { CountUp } from "@/components/crm/dashboard/CountUp";
import type { DashboardMetrics } from "@/lib/crm-metrics";
import { MoneyCount } from "./MoneyCount";

// Segunda banda de indicadores: lectura comercial fina (forecast, ticket,
// estancamiento y valor perdido). Misma familia visual que KpiCards, media
// escala abajo para que no compita con la cabecera de leads.
const num = "font-display font-semibold text-[26px] leading-none tracking-[-0.025em] tabular-nums text-navy";
const money = "font-display font-semibold text-[22px] leading-none tracking-[-0.02em] tabular-nums text-navy";
const alert = "font-display font-semibold text-[26px] leading-none tracking-[-0.025em] tabular-nums text-[#be123c]";

type Kpi = {
  key: string;
  label: string;
  value: number;
  display: "int" | "money";
  empty: boolean;
  context: string;
  cls?: string;
};

export function CommercialKpis({ totals }: { totals: DashboardMetrics["totals"] }) {
  const closedValue = totals.wonValue + totals.lostValue;
  const lostShare = closedValue > 0 ? Math.round((totals.lostValue / closedValue) * 100) : 0;

  const cards: Kpi[] = [
    {
      key: "weighted",
      label: "Valor ponderado del pipeline",
      value: Math.round(totals.weightedPipeline),
      display: "money",
      empty: totals.weightedPipeline === 0,
      context:
        totals.weightedPipeline === 0
          ? "Sin oportunidades abiertas"
          : "Ajustado por probabilidad de etapa",
    },
    {
      key: "ticket",
      label: "Ticket promedio ganado",
      value: totals.avgWonTicket === null ? 0 : Math.round(totals.avgWonTicket),
      display: "money",
      empty: totals.avgWonTicket === null,
      context:
        totals.avgWonTicket === null
          ? "Sin cierres ganados"
          : `${totals.won} ${totals.won === 1 ? "venta cerrada" : "ventas cerradas"} en el periodo`,
    },
    {
      key: "stalled",
      label: "Oportunidades estancadas",
      value: totals.stalledOpen,
      display: "int",
      empty: false,
      context:
        totals.stalledOpen === 0
          ? "Sin oportunidades detenidas"
          : "Abiertas sin actividad en 7 días",
      cls: totals.stalledOpen > 0 ? alert : undefined,
    },
    {
      key: "lostValue",
      label: "Valor perdido",
      value: totals.lostValue,
      display: "money",
      empty: totals.lostValue === 0,
      context:
        totals.lostValue === 0
          ? "Sin valor perdido en el periodo"
          : `${lostShare}% del valor cerrado en el periodo`,
    },
  ];

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-line bg-[#cdd6e6] shadow-[0_1px_2px_rgba(16,32,58,0.05),0_12px_26px_-16px_rgba(16,32,58,0.18)]">
      <div className="grid grid-cols-2 gap-px xl:grid-cols-4">
        {cards.map((c, i) => {
          const sizeCls = c.cls ?? (!c.empty && c.display === "money" ? money : num);

          return (
            <motion.div
              key={c.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="flex min-h-[124px] flex-col bg-white p-5"
            >
              <p className="text-[12px] font-medium text-ink">{c.label}</p>

              <div className="mt-auto pt-4">
                {c.empty ? (
                  <span className={`${sizeCls} text-line`}>–</span>
                ) : c.display === "money" ? (
                  <MoneyCount value={c.value} className={sizeCls} />
                ) : (
                  <CountUp value={c.value} duration={1} delay={0.1} className={sizeCls} />
                )}
              </div>

              <p className="mt-3 text-[12px] leading-snug text-ink">{c.context}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
