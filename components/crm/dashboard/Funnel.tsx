"use client";

import { motion, useReducedMotion } from "motion/react";
import type { DashboardMetrics } from "@/lib/crm-metrics";
import { STATUS_LABELS, STATUS_META } from "@/lib/crm-status";
import type { LeadStatus } from "@/lib/schema";
import { fmtMoney } from "./format";

// Secuencia del embudo. "Ganado" es el último escalón de la misma barra, no un
// bloque aparte. "Perdido" no entra en la secuencia: se reporta como fuga.
const STAGE_ORDER: LeadStatus[] = ["new", "contacted", "following_up", "proposal", "won"];

type Stage = {
  status: LeadStatus;
  reached: number;
  value: number;
  stepPct: number | null;
};

export function Funnel({ funnel }: { funnel: DashboardMetrics["funnel"] }) {
  const reduce = useReducedMotion();
  const map = new Map(funnel.map((f) => [f.status, f]));
  const at = (s: LeadStatus) => map.get(s) ?? { count: 0, value: 0 };

  // Acumulado: un lead en la etapa i pasó por todas las anteriores, así que
  // cada barra suma su etapa y las posteriores. Queda monótona decreciente.
  const stages: Stage[] = STAGE_ORDER.map((status, i) => {
    const rest = STAGE_ORDER.slice(i);
    return {
      status,
      reached: rest.reduce((a, s) => a + at(s).count, 0),
      value: rest.reduce((a, s) => a + at(s).value, 0),
      stepPct: null,
    };
  });
  for (let i = 0; i < stages.length - 1; i++) {
    const prev = stages[i].reached;
    stages[i].stepPct = prev > 0 ? Math.round((stages[i + 1].reached / prev) * 100) : null;
  }

  const lost = at("lost");
  const entered = stages[0].reached;
  const total = entered + lost.count;
  const lostPct = total > 0 ? Math.round((lost.count / total) * 100) : 0;
  const lostMeta = STATUS_META.lost;

  return (
    <div className="panel-card flex h-full flex-col p-5">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-navy">Embudo por etapa</h2>
        <p className="mt-1 text-[12px] text-ink">
          Leads del periodo que alcanzaron cada etapa, acumulado
        </p>
      </div>

      {total === 0 ? (
        <p className="mt-6 text-[13px] text-ink">Sin datos en este periodo.</p>
      ) : (
        <>
          {entered > 0 ? (
            <ul className="mb-4 mt-5">
              {stages.map((s, i) => (
                <li key={s.status}>
                  <Bar
                    status={s.status}
                    reached={s.reached}
                    value={s.value}
                    width={s.reached > 0 ? Math.max(3, (s.reached / entered) * 100) : 0}
                    delay={i * 0.07}
                    reduce={!!reduce}
                    last={i === stages.length - 1}
                  />
                  {i < stages.length - 1 && (
                    <Step
                      pct={s.stepPct}
                      from={STATUS_LABELS[s.status]}
                      to={STATUS_LABELS[stages[i + 1].status]}
                      delay={0.2 + i * 0.07}
                      reduce={!!reduce}
                    />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-[13px] text-ink">
              Ningún lead del periodo sigue abierto ni se ganó.
            </p>
          )}

          <div className="mt-auto rounded-lg border-2 border-line bg-surface px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="flex items-baseline gap-1.5">
                <span
                  className="size-1.5 shrink-0 translate-y-[-1px] rounded-full"
                  style={{ background: lost.count > 0 ? lostMeta.color : "var(--color-bar-muted)" }}
                />
                <span className="text-[12px] font-medium text-navy/80">Perdidos en el periodo</span>
              </span>
              <span className="shrink-0 text-[12px] tabular-nums text-ink">{lostPct}% del total</span>
            </div>
            <p className="mt-1 pl-3 text-[12.5px] tabular-nums text-navy">
              {lost.count} {lost.count === 1 ? "lead" : "leads"}
              {lost.value > 0 && <span className="text-ink"> · {fmtMoney(lost.value)}</span>}
            </p>
          </div>
        </>
      )}
    </div>
  );
}

// Barra izquierda-alineada sobre pista completa: el ancho relativo al primer
// escalón dibuja el estrechamiento del embudo sin esconder las etapas en cero.
function Bar({
  status,
  reached,
  value,
  width,
  delay,
  reduce,
  last,
}: {
  status: LeadStatus;
  reached: number;
  value: number;
  width: number;
  delay: number;
  reduce: boolean;
  last: boolean;
}) {
  const meta = STATUS_META[status];
  const label = STATUS_LABELS[status];
  return (
    <div title={`${label}: ${reached}${value > 0 ? ` · ${fmtMoney(value)}` : ""}`}>
      <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
        <span className="flex items-baseline gap-1.5 truncate">
          <span className="size-1.5 shrink-0 translate-y-[-1px] rounded-full" style={{ background: meta.color }} />
          <span className={`truncate ${last ? "font-semibold text-navy" : "font-medium text-navy/80"}`}>
            {label}
          </span>
        </span>
        <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
          <span className="font-semibold text-navy">{reached}</span>
          {value > 0 && <span className="text-[12.5px] text-ink">{fmtMoney(value)}</span>}
        </span>
      </div>
      <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-track">
        {width > 0 && (
          <motion.div
            className={`h-full rounded-full ${last ? "bg-accent" : "bg-brand"}`}
            style={{
              width: `${width}%`,
              transformOrigin: "left center",
            }}
            initial={{ scaleX: reduce ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={reduce ? { duration: 0 } : { duration: 0.65, delay, ease: [0.16, 1, 0.3, 1] }}
          />
        )}
      </div>
    </div>
  );
}

// Tasa de paso entre dos etapas consecutivas. Sin leads en la etapa previa no
// hay porcentaje que reportar: queda solo el conector.
function Step({
  pct,
  from,
  to,
  delay,
  reduce,
}: {
  pct: number | null;
  from: string;
  to: string;
  delay: number;
  reduce: boolean;
}) {
  return (
    <div className="flex items-center gap-2 py-1.5 pl-[2px]">
      <span className="h-4 w-px shrink-0 bg-line" />
      {pct !== null && (
        <motion.span
          className="truncate text-[12.5px] text-ink"
          title={`${pct}% pasó de ${from} a ${to}`}
          initial={{ opacity: reduce ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={reduce ? { duration: 0 } : { duration: 0.4, delay }}
        >
          <span className="font-semibold tabular-nums text-navy/75">{pct}%</span> pasó a{" "}
          {to.toLowerCase()}
        </motion.span>
      )}
    </div>
  );
}
