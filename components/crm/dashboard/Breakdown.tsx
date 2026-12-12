"use client";

import { motion, useReducedMotion } from "motion/react";

export type BreakdownRow = { label: string; count: number };

// Barras horizontales reutilizables para origen e interés.
// Acento con disciplina: solo la fila líder lleva color de marca, el resto neutro.
export function Breakdown({
  title,
  subtitle,
  rows,
  emptyCopy,
}: {
  title: string;
  subtitle: string;
  rows: BreakdownRow[];
  emptyCopy: string;
}) {
  const reduce = useReducedMotion();
  const max = Math.max(1, ...rows.map((r) => r.count));
  const total = rows.reduce((a, r) => a + r.count, 0);

  return (
    <div className="panel-card flex h-full flex-col p-5">
      <div>
        <h2 className="font-display text-[15px] font-semibold text-navy">{title}</h2>
        <p className="mt-1 text-[12px] text-ink">{subtitle}</p>
      </div>

      {total === 0 ? (
        <p className="mt-6 text-[13px] text-ink">{emptyCopy}</p>
      ) : (
        <>
          <ul className="mt-5 space-y-3.5">
            {rows.map((r, i) => {
              const lead = r.count === max;
              const pct = Math.round((r.count / total) * 100);
              return (
                <li key={r.label} className="group" title={`${r.label}: ${r.count} (${pct}%)`}>
                  <div className="flex items-baseline justify-between gap-3 text-[12.5px]">
                    <span
                      className={`truncate font-medium ${lead ? "text-navy" : "text-navy/75"}`}
                    >
                      {r.label}
                    </span>
                    <span className="shrink-0 tabular-nums text-navy/80">
                      {r.count}
                      <span className="ml-1.5 text-ink">{pct}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track">
                    <motion.div
                      className={`h-full rounded-full ${lead ? "bg-brand" : "bg-bar-muted"}`}
                      style={{
                        width: `${Math.max(4, (r.count / max) * 100)}%`,
                        transformOrigin: "left center",
                      }}
                      initial={{ scaleX: reduce ? 1 : 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.65, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-auto flex items-baseline justify-between gap-3 border-t border-line pt-4 text-[12px]">
            <span className="text-ink">Total</span>
            <span className="font-medium tabular-nums text-navy">{total}</span>
          </div>
        </>
      )}
    </div>
  );
}
