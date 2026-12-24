"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { DashboardMetrics } from "@/lib/crm-metrics";

const W = 640;
const H = 240;
const PAD = { top: 16, right: 14, bottom: 28, left: 30 };

const BRAND = "#0b1d3a";

export function TrendChart({ trend }: { trend: DashboardMetrics["trend"] }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  const geo = useMemo(() => {
    if (trend.length === 0) return null;
    const innerW = W - PAD.left - PAD.right;
    const innerH = H - PAD.top - PAD.bottom;
    const base = PAD.top + innerH;

    const rawMax = Math.max(1, ...trend.map((t) => t.leads));
    const step = Math.max(1, Math.ceil(rawMax / 4));
    const yMax = Math.ceil(rawMax / step) * step;
    const yTicks: number[] = [];
    for (let v = 0; v <= yMax; v += step) yTicks.push(v);

    const bandW = innerW / trend.length;
    const barW = Math.min(34, bandW * 0.56);
    const yFn = (v: number) => PAD.top + innerH - (innerH * v) / yMax;
    const cx = (i: number) => PAD.left + bandW * i + bandW / 2;

    const bars = trend.map((t, i) => {
      const x = cx(i) - barW / 2;
      const yLeads = yFn(t.leads);
      const yWon = yFn(t.won);
      return {
        ...t,
        i,
        x,
        cx: cx(i),
        barW,
        yLeads,
        hLeads: base - yLeads,
        yWon,
        hWon: base - yWon,
      };
    });

    return { bars, base, innerW, yMax, yTicks, yFn, bandW };
  }, [trend]);

  const total = trend.reduce((s, t) => s + t.leads, 0);
  const active = hover != null && geo ? geo.bars[hover] : null;

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!geo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xView = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.floor((xView - PAD.left) / geo.bandW);
    setHover(idx >= 0 && idx < trend.length ? idx : null);
  }

  const labelEvery = geo ? Math.max(1, Math.ceil(trend.length / 6)) : 1;

  return (
    <div className="panel-card flex h-full flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-[15px] font-semibold text-navy">Tendencia de leads</h2>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-[32px] font-semibold leading-none tracking-[-0.025em] tabular-nums text-navy">
              {total}
            </span>
            <span className="text-[12px] text-ink">nuevos leads, por semana</span>
          </div>
        </div>
        <div className="flex items-center gap-3 text-[12.5px] text-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-brand/30" />
            Leads
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-brand" />
            Ganados
          </span>
        </div>
      </div>

      {!geo ? (
        <p className="mt-6 text-[13px] text-ink">Sin datos en este periodo.</p>
      ) : (
        <div className="relative mt-5 flex-1">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full"
            role="img"
            aria-label="Tendencia de leads por semana"
            onMouseMove={onMove}
            onMouseLeave={() => setHover(null)}
          >
            {/* gridlines + etiquetas Y */}
            {geo.yTicks.map((v) => {
              const yy = geo.yFn(v);
              return (
                <g key={v}>
                  <line
                    x1={PAD.left}
                    y1={yy}
                    x2={W - PAD.right}
                    y2={yy}
                    stroke={v === 0 ? "#c4cfe0" : "#d8e0ec"}
                    strokeWidth="1"
                    strokeDasharray={v === 0 ? "0" : "3 4"}
                  />
                  <text x={PAD.left - 8} y={yy + 3} textAnchor="end" fontSize="10" fill="#5b6678">
                    {v}
                  </text>
                </g>
              );
            })}

            {/* barras */}
            {geo.bars.map((b) => {
              const on = hover === b.i;
              return (
                <g key={b.i}>
                  {b.hLeads > 0 && (
                    <motion.rect
                      x={b.x}
                      width={b.barW}
                      rx={3}
                      initial={reduce ? false : { y: geo.base, height: 0 }}
                      animate={{ y: b.yLeads, height: b.hLeads }}
                      transition={{ duration: 0.6, delay: 0.04 * b.i, ease: [0.16, 1, 0.3, 1] }}
                      fill={BRAND}
                      fillOpacity={on ? 0.42 : 0.26}
                    />
                  )}
                  {b.hWon > 0 && (
                    <motion.rect
                      x={b.x}
                      width={b.barW}
                      rx={3}
                      initial={reduce ? false : { y: geo.base, height: 0 }}
                      animate={{ y: b.yWon, height: b.hWon }}
                      transition={{ duration: 0.6, delay: 0.08 + 0.04 * b.i, ease: [0.16, 1, 0.3, 1] }}
                      fill={BRAND}
                    />
                  )}
                </g>
              );
            })}

            {/* etiquetas X */}
            {geo.bars
              .filter((b) => b.i % labelEvery === 0 || b.i === trend.length - 1)
              .map((b) => (
                <text
                  key={b.i}
                  x={b.cx}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#5b6678"
                >
                  {b.label}
                </text>
              ))}
          </svg>

          {active && (
            <div
              className="pointer-events-none absolute z-10 rounded-lg border-2 border-line bg-white px-2.5 py-1.5 text-center shadow-card-sm"
              style={{
                left: `${Math.min(88, Math.max(12, (active.cx / W) * 100))}%`,
                top: `${(active.yLeads / H) * 100}%`,
                transform: "translate(-50%, -100%)",
                marginTop: "-10px",
              }}
            >
              <p className="text-[12.5px] font-medium text-ink">Semana del {active.label}</p>
              <p className="text-[14px] font-semibold leading-tight tabular-nums text-navy">
                {active.leads} {active.leads === 1 ? "lead" : "leads"}
                {active.won > 0 && (
                  <span className="text-brand-dark"> · {active.won} ganados</span>
                )}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
