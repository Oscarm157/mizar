"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Calculator, TrendingUp, Send } from "lucide-react";
import { formatMoney, type Moneda } from "@/components/propiedades/data";
import { openLead } from "@/lib/ui-events";
import { trackEvent } from "@/lib/analytics";

// Regla del desarrollador (reunión 10 dic 2026): precio por m² × m² = total;
// enganche 10%; el resto en mensualidades fijas sin intereses.
export type CalcDefaults = {
  m2?: number;
  precioM2?: number;
  moneda?: Moneda;
  enganchePct?: number;
  plazoMeses?: number;
  plusvaliaPct?: number;
  titulo?: string;
  /** Si viene, el total queda fijo (casas con precio cerrado). */
  precioFijo?: number;
};

const PLAZOS = [12, 24, 36, 60, 84, 120];

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[0.85rem] font-medium text-ink">{label}</span>
        <span className="text-[1rem] font-semibold text-navy tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-full accent-[var(--color-accent)]"
        style={{
          background: `linear-gradient(90deg, var(--color-accent) ${pct}%, var(--color-track) ${pct}%)`,
        }}
      />
    </label>
  );
}

export default function Calculadora({
  defaults = {},
  compact = false,
}: {
  defaults?: CalcDefaults;
  compact?: boolean;
}) {
  const reduce = useReducedMotion();
  const moneda = defaults.moneda ?? "USD";
  const fijo = defaults.precioFijo;
  const [m2, setM2] = useState(defaults.m2 ?? 160);
  const [precioM2, setPrecioM2] = useState(defaults.precioM2 ?? 250);
  const [enganchePct, setEnganchePct] = useState(defaults.enganchePct ?? 10);
  const [plazo, setPlazo] = useState(defaults.plazoMeses ?? 120);
  const [plusvalia, setPlusvalia] = useState(defaults.plusvaliaPct ?? 6);
  const [touched, setTouched] = useState(false);

  const touch = <T,>(fn: (v: T) => void) => (v: T) => {
    if (!touched) {
      setTouched(true);
      trackEvent("calculadora_uso", { titulo: defaults.titulo ?? "general" });
    }
    fn(v);
  };

  const r = useMemo(() => {
    const total = fijo ?? m2 * precioM2;
    const enganche = total * (enganchePct / 100);
    const mensualidad = (total - enganche) / plazo;
    const years = Math.max(1, Math.round(plazo / 12));
    const proyeccion = Array.from({ length: years + 1 }, (_, i) => total * Math.pow(1 + plusvalia / 100, i));
    return { total, enganche, mensualidad, years, proyeccion, final: proyeccion[proyeccion.length - 1] };
  }, [fijo, m2, precioM2, enganchePct, plazo, plusvalia]);

  const max = Math.max(...r.proyeccion);
  const fmt = (n: number) => formatMoney(Math.round(n), moneda);

  const resumen = `Corrida${defaults.titulo ? ` de ${defaults.titulo}` : ""}: ${fijo ? "" : `${m2} m² a ${fmt(precioM2)}/m², `}total ${fmt(r.total)}, enganche ${enganchePct}% (${fmt(r.enganche)}), ${plazo} mensualidades de ${fmt(r.mensualidad)}.`;

  return (
    <div className={`grid gap-6 ${compact ? "" : "lg:grid-cols-[1fr_1.05fr] lg:gap-10"}`}>
      <div className="space-y-6 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <p className="flex items-center gap-2 text-[0.95rem] font-semibold text-navy">
          <Calculator className="h-5 w-5 text-accent" />
          Arma tu plan de pagos
        </p>
        {!fijo && (
          <>
            <Slider label="Tamaño del lote" value={m2} min={90} max={1000} step={10} onChange={touch(setM2)} display={`${m2} m²`} />
            <Slider
              label="Precio por m²"
              value={precioM2}
              min={moneda === "USD" ? 20 : 300}
              max={moneda === "USD" ? 600 : 12000}
              step={moneda === "USD" ? 5 : 50}
              onChange={touch(setPrecioM2)}
              display={fmt(precioM2)}
            />
          </>
        )}
        <Slider label="Enganche" value={enganchePct} min={10} max={60} step={5} onChange={touch(setEnganchePct)} display={`${enganchePct}%`} />
        <div>
          <span className="text-[0.85rem] font-medium text-ink">Plazo</span>
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {PLAZOS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => touch(setPlazo)(p)}
                className={`rounded-xl border py-2.5 text-[0.85rem] font-semibold transition-colors ${
                  plazo === p ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy/40"
                }`}
              >
                {p / 12 >= 1 ? `${p / 12} ${p === 12 ? "año" : "años"}` : `${p} m`}
              </button>
            ))}
          </div>
        </div>
        <Slider
          label="Plusvalía anual estimada"
          value={plusvalia}
          min={0}
          max={15}
          step={1}
          onChange={touch(setPlusvalia)}
          display={`${plusvalia}%`}
        />
      </div>

      <div className="flex flex-col rounded-3xl bg-mizar-gradient p-5 text-white sm:p-7">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 rounded-2xl bg-white/10 p-4">
            <p className="text-[0.8rem] text-white/70">Tu mensualidad</p>
            <motion.p
              key={Math.round(r.mensualidad)}
              initial={reduce ? false : { opacity: 0.4, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[2.2rem] font-bold leading-tight tracking-tight sm:text-[2.6rem]"
            >
              {fmt(r.mensualidad)}
            </motion.p>
            <p className="text-[0.8rem] text-white/70">{plazo} pagos fijos</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[0.78rem] text-white/70">Enganche</p>
            <p className="text-[1.15rem] font-semibold">{fmt(r.enganche)}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[0.78rem] text-white/70">Precio total</p>
            <p className="text-[1.15rem] font-semibold">{fmt(r.total)}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="flex items-center gap-2 text-[0.85rem] font-medium text-white/80">
            <TrendingUp className="h-4 w-4 text-accent" />
            Valor estimado en {r.years} {r.years === 1 ? "año" : "años"}:{" "}
            <span className="font-semibold text-white">{fmt(r.final)}</span>
          </p>
          <div className="mt-4 flex h-28 items-end gap-1.5" aria-hidden>
            {r.proyeccion.map((v, i) => (
              <motion.div
                key={i}
                className={`flex-1 rounded-t-md ${i === r.proyeccion.length - 1 ? "bg-accent" : "bg-lavender/60"}`}
                initial={false}
                animate={{ height: `${Math.max(8, (v / max) * 100)}%` }}
                transition={{ duration: reduce ? 0 : 0.35 }}
              />
            ))}
          </div>
          <p className="mt-2 text-[0.72rem] leading-snug text-white/55">
            Ejercicio ilustrativo. La plusvalía no está garantizada; precios y condiciones los confirma un asesor.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            trackEvent("calculadora_lead", { titulo: defaults.titulo ?? "general" });
            openLead({
              title: "Te mandamos esta corrida",
              interes: defaults.titulo ?? "Lote con financiamiento",
              mensaje: resumen,
            });
          }}
          className="btn-accent mt-6 w-full !py-3.5"
        >
          <Send className="h-4 w-4" />
          Quiero esta corrida y disponibilidad
        </button>
      </div>
    </div>
  );
}
