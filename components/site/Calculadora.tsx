"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronDown, TrendingUp } from "lucide-react";
import { formatMoney, type Moneda } from "@/components/propiedades/data";
import { openLead } from "@/lib/ui-events";
import { trackEvent } from "@/lib/analytics";
import { LOTES_LOS_VENADOS, type Lote } from "@/lib/los-venados";

// Regla del desarrollador (reunión 10 dic 2026): es una regla de tres.
// m² × precio del tipo de lote = total; enganche mínimo 10%; el resto en
// mensualidades fijas sin intereses. La plusvalía la fija el desarrollo (4%
// anual por defecto, la cifra que usó Enrique); el visitante no la inventa.
export type TipoLote = {
  label: string;
  precioM2: number;
  nota?: string;
  /** Lotes reales del plano para este tipo: la calculadora solo ofrece estos tamaños. */
  lotes?: Lote[];
  /** Tamaños de acceso rápido (m²), tomados de los que sí existen en el plano. */
  tamanos?: number[];
};

export type CalcDefaults = {
  m2?: number;
  precioM2?: number;
  moneda?: Moneda;
  enganchePct?: number;
  plazoMeses?: number;
  plusvaliaPct?: number;
  titulo?: string;
  /** Tipos de lote con su precio por m² (p. ej. habitacional y comercial). */
  tipos?: TipoLote[];
  /** Si viene, el total queda fijo (casas con precio cerrado). */
  precioFijo?: number;
};

/** Los Venados: precios de la reunión del 10 de diciembre de 2026. */
export const LOTES_VENADOS: TipoLote[] = [
  {
    label: "Habitacional",
    precioM2: 250,
    nota: "Para construir tu casa",
    lotes: LOTES_LOS_VENADOS.filter((l) => l.manzana !== 1),
    tamanos: [120, 140, 160, 200, 240, 280],
  },
  {
    label: "Comercial",
    precioM2: 350,
    nota: "Manzana 1, para local",
    lotes: LOTES_LOS_VENADOS.filter((l) => l.manzana === 1),
    tamanos: [160, 210, 250, 275],
  },
];

const PLAZOS = [12, 24, 36, 60, 84, 120, 180];
const ENGANCHES = [10, 20, 30, 50];
const HORIZONTE = 10; // años para la proyección de plusvalía

function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
  render,
  cols,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (v: T) => void;
  render: (v: T) => React.ReactNode;
  cols: string;
}) {
  return (
    <div role="group" aria-label={label}>
      <span className="block text-[1rem] font-semibold text-navy">{label}</span>
      <div className={`mt-2.5 grid gap-2 ${cols}`}>
        {options.map((o) => (
          <button
            key={String(o)}
            type="button"
            aria-pressed={value === o}
            onClick={() => onChange(o)}
            className={`rounded-xl border-2 px-2 py-2.5 text-[0.92rem] font-semibold transition-colors ${
              value === o ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy/50"
            }`}
          >
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Calculadora({
  defaults = {},
  compact = false,
  detalleCerrado = false,
}: {
  defaults?: CalcDefaults;
  compact?: boolean;
  /** "Así se calcula" plegado (en el inicio, para no alargar la página). */
  detalleCerrado?: boolean;
}) {
  const reduce = useReducedMotion();
  const moneda = defaults.moneda ?? "USD";
  const fijo = defaults.precioFijo;
  const tipos: TipoLote[] = defaults.tipos?.length
    ? defaults.tipos
    : [{ label: "Lote", precioM2: defaults.precioM2 ?? 250 }];
  const baseM2 = defaults.m2 ?? 160;
  const minEnganche = defaults.enganchePct ?? 10;
  const maxPlazo = defaults.plazoMeses ?? 120;
  const plazos = PLAZOS.filter((p) => p <= maxPlazo);
  const enganches = [minEnganche, ...ENGANCHES.filter((e) => e > minEnganche)].slice(0, 4);
  const plusvalia = defaults.plusvaliaPct ?? 4;

  const [tipoIdx, setTipoIdx] = useState(0);
  const [m2, setM2] = useState(baseM2);
  // Lote exacto del plano ("manzana-lote"), si el visitante eligió uno.
  const [loteSel, setLoteSel] = useState("");
  const [enganchePct, setEnganchePct] = useState(minEnganche);
  const [plazo, setPlazo] = useState(maxPlazo);
  const [touched, setTouched] = useState(false);
  const tipo = tipos[tipoIdx] ?? tipos[0];

  const touch = <T,>(fn: (v: T) => void) => (v: T) => {
    if (!touched) {
      setTouched(true);
      trackEvent("calculadora_uso", { titulo: defaults.titulo ?? "general" });
    }
    fn(v);
  };

  const r = useMemo(() => {
    const total = fijo ?? m2 * tipo.precioM2;
    const enganche = total * (enganchePct / 100);
    const mensualidad = (total - enganche) / plazo;
    const proyeccion = Array.from({ length: HORIZONTE + 1 }, (_, i) => total * Math.pow(1 + plusvalia / 100, i));
    const final = proyeccion[HORIZONTE];
    return { total, enganche, mensualidad, proyeccion, final, ganancia: final - total };
  }, [fijo, m2, tipo.precioM2, enganchePct, plazo, plusvalia]);

  const fmt = (n: number) => formatMoney(Math.round(n), moneda);
  const lotes = tipo.lotes ?? [];
  const tamanos = tipo.tamanos ?? [];
  const todos = tipos.flatMap((t, i) => (t.lotes ?? []).map((l) => ({ ...l, tipoIdx: i })));
  const manzanas = [...new Set(todos.map((l) => l.manzana))].sort((a, b) => a - b);
  const loteTxt = loteSel ? `manzana ${loteSel.split("-")[0]}, lote ${loteSel.split("-")[1]}, ` : "";
  const m2Txt = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 }).format(m2);

  function elegirTipo(i: number) {
    setTipoIdx(i);
    setLoteSel("");
    const t = tipos[i];
    if (t?.tamanos?.length && !t.tamanos.includes(m2)) setM2(t.tamanos.includes(baseM2) ? baseM2 : t.tamanos[0]);
  }
  function elegirTamano(v: number) {
    setM2(v);
    setLoteSel("");
  }
  function elegirLote(id: string) {
    setLoteSel(id);
    const l = todos.find((x) => `${x.manzana}-${x.lote}` === id);
    if (!l) return;
    setM2(l.m2);
    setTipoIdx(l.tipoIdx);
  }
  // El plano interactivo manda aquí el lote elegido ("manzana-lote").
  const elegirLoteRef = useRef(elegirLote);
  useEffect(() => {
    elegirLoteRef.current = elegirLote;
  });
  useEffect(() => {
    const on = (e: Event) => elegirLoteRef.current(String((e as CustomEvent).detail));
    window.addEventListener("mizar:lote", on);
    return () => window.removeEventListener("mizar:lote", on);
  }, []);
  const plazoTxt = (p: number) => `${p / 12} ${p === 12 ? "año" : "años"}`;

  const resumen = `Corrida${defaults.titulo ? ` de ${defaults.titulo}` : ""}: ${
    fijo ? "" : `${loteTxt}lote ${tipo.label.toLowerCase()} de ${m2Txt} m² a ${fmt(tipo.precioM2)}/m², `
  }total ${fmt(r.total)}, enganche ${enganchePct}% (${fmt(r.enganche)}), ${plazo} mensualidades de ${fmt(r.mensualidad)}.`;

  const corridaHref = `/calculadora/corrida?${new URLSearchParams({
    t: defaults.titulo ?? "Los Venados",
    ...(fijo ? { total: String(fijo) } : { tipo: tipos.length > 1 ? tipo.label : "", m2: String(m2), p: String(tipo.precioM2) }),
    mon: moneda,
    e: String(enganchePct),
    n: String(plazo),
    pv: String(plusvalia),
  })}`;

  return (
    <div className={`grid gap-6 ${compact ? "" : "lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-10"}`}>
      {/* Celular: el resultado viaja pegado arriba mientras mueves los controles. */}
      <div className="sticky top-[4.25rem] z-20 -mb-2 flex items-center justify-between gap-3 rounded-2xl bg-navy px-4 py-3 text-white shadow-card lg:hidden">
        <div>
          <p className="text-[0.75rem] text-white/70">Tu mensualidad</p>
          <p className="font-display text-[1.35rem] font-bold leading-tight tabular-nums">{fmt(r.mensualidad)}</p>
        </div>
        <div className="text-right">
          <p className="text-[0.75rem] text-white/70">Enganche</p>
          <p className="text-[1rem] font-semibold tabular-nums">{fmt(r.enganche)}</p>
        </div>
      </div>
      <div className="divide-y-2 divide-line overflow-hidden rounded-3xl border-2 border-line bg-white [&>*]:p-5 sm:[&>*]:p-6">
        {!fijo && (
          <>
            {tipos.length > 1 && (
              <div role="group" aria-label="Tipo de lote">
                <span className="block text-[1rem] font-semibold text-navy">Tipo de lote</span>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {tipos.map((t, i) => (
                    <button
                      key={t.label}
                      type="button"
                      aria-pressed={tipoIdx === i}
                      onClick={() => touch(elegirTipo)(i)}
                      className={`rounded-2xl border-2 p-3 text-left transition-colors ${
                        tipoIdx === i ? "border-navy bg-navy text-white" : "border-line text-navy hover:border-navy/40"
                      }`}
                    >
                      <span className="block font-semibold">{t.label}</span>
                      <span className={`block text-[0.85rem] ${tipoIdx === i ? "text-white/75" : "text-ink"}`}>
                        {fmt(t.precioM2)} por m²
                      </span>
                      {t.nota && (
                        <span className={`mt-0.5 block text-[0.8rem] ${tipoIdx === i ? "text-white/60" : "text-ink/70"}`}>
                          {t.nota}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {tamanos.length > 0 ? (
              <div>
                <Chips
                  label="Tamaño del lote"
                  options={tamanos}
                  value={loteSel ? -1 : m2}
                  onChange={touch(elegirTamano)}
                  render={(t) => `${t} m²`}
                  cols="grid-cols-3"
                />
                <p className="mt-2 text-[0.82rem] leading-snug text-ink">
                  Son los tamaños del plano: {lotes.length} lotes de {Math.round(Math.min(...lotes.map((l) => l.m2)))} a{" "}
                  {Math.round(Math.max(...lotes.map((l) => l.m2)))} m². La mayoría mide {baseM2} m².
                </p>
                <label className="mt-4 block">
                  <span className="text-[0.85rem] font-medium text-ink">¿Ya viste un lote en el plano?</span>
                  <span className="relative mt-2 block">
                    <select
                      value={loteSel}
                      onChange={(e) => (e.target.value ? touch(elegirLote)(e.target.value) : setLoteSel(""))}
                      className="h-12 w-full appearance-none rounded-xl border-2 border-line bg-white pl-4 pr-10 text-[0.95rem] font-medium text-navy focus:border-navy focus:outline-none"
                    >
                      <option value="">Elegir manzana y lote</option>
                      {manzanas.map((m) => (
                        <optgroup key={m} label={`Manzana ${m}`}>
                          {todos
                            .filter((l) => l.manzana === m)
                            .map((l) => (
                              <option key={l.lote} value={`${l.manzana}-${l.lote}`}>
                                M{l.manzana} · Lote {l.lote} · {l.m2} m²
                              </option>
                            ))}
                        </optgroup>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink" />
                  </span>
                </label>
              </div>
            ) : (
              <p className="flex items-baseline justify-between gap-3">
                <span className="block text-[1rem] font-semibold text-navy">Tamaño del lote</span>
                <span className="text-[1rem] font-semibold text-navy tabular-nums">{m2Txt} m²</span>
              </p>
            )}
          </>
        )}
        <Chips
          label="Enganche"
          options={enganches}
          value={enganchePct}
          onChange={touch(setEnganchePct)}
          render={(e) => `${e}%`}
          cols="grid-cols-4"
        />
        <Chips
          label="Plazo"
          options={plazos}
          value={plazo}
          onChange={touch(setPlazo)}
          render={plazoTxt}
          cols="grid-cols-3"
        />
        {/* La cuenta a la vista: regla de tres, sin letra chiquita */}
        <details open={!detalleCerrado} className="group bg-surface text-[0.9rem] leading-relaxed text-ink">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[1rem] font-semibold text-navy [&::-webkit-details-marker]:hidden">
            Así se calcula
            <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-3">
            {!fijo && (
              <p className="tabular-nums">
                {m2Txt} m² × {fmt(tipo.precioM2)} = <span className="font-semibold text-navy">{fmt(r.total)}</span>
              </p>
            )}
            <p className="tabular-nums">
              Enganche {enganchePct}% = <span className="font-semibold text-navy">{fmt(r.enganche)}</span>
            </p>
            <p className="tabular-nums">
              Resto {fmt(r.total - r.enganche)} ÷ {plazo} meses ={" "}
              <span className="font-semibold text-navy">{fmt(r.mensualidad)}</span>
            </p>
          </div>
        </details>
      </div>

      <div className="flex flex-col rounded-3xl bg-navy p-5 text-white sm:p-7">
        <p className="text-[0.85rem] text-white/70">Tu mensualidad</p>
        <motion.p
          key={Math.round(r.mensualidad)}
          initial={reduce ? false : { opacity: 0.4, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-display text-[2.6rem] font-bold leading-tight tracking-tight sm:text-[3rem]"
        >
          {fmt(r.mensualidad)}
        </motion.p>
        <p className="text-[0.85rem] text-white/70">
          {plazo} pagos fijos ({plazoTxt(plazo)}), sin intereses
        </p>
        <dl className="mt-5 divide-y divide-white/15 border-y border-white/15 text-[0.95rem]">
          <div className="flex justify-between gap-3 py-3">
            <dt className="text-white/70">Enganche ({enganchePct}%)</dt>
            <dd className="font-semibold">{fmt(r.enganche)}</dd>
          </div>
          <div className="flex justify-between gap-3 py-3">
            <dt className="text-white/70">Precio total</dt>
            <dd className="font-semibold">{fmt(r.total)}</dd>
          </div>
        </dl>

        {/* Plusvalía: la cifra que más vende, explicada sin tecnicismos */}
        {plusvalia > 0 && (
          <div className="mt-6 rounded-2xl bg-white/[0.07] p-4 sm:p-5">
            <p className="flex items-center gap-2 text-[0.9rem] font-medium text-white/85">
              <TrendingUp className="h-4 w-4 text-accent" />
              Lo que podría ganar tu terreno en {HORIZONTE} años
            </p>
            <motion.p
              key={Math.round(r.ganancia)}
              initial={reduce ? false : { opacity: 0.4, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-1 font-display text-[2.2rem] font-bold leading-tight tracking-tight text-accent sm:text-[2.5rem]"
            >
              +{fmt(r.ganancia)}
            </motion.p>
            <p className="text-[0.9rem] text-white/75">
              Hoy cuesta {fmt(r.total)}; en {HORIZONTE} años valdría cerca de{" "}
              <span className="font-semibold text-white">{fmt(r.final)}</span>.
            </p>
            <div className="mt-4 flex h-20 items-end gap-1" aria-hidden>
              {r.proyeccion.map((v, i) => (
                <motion.div
                  key={i}
                  className={`flex-1 rounded-t ${i === HORIZONTE ? "bg-accent" : "bg-white/25"}`}
                  initial={false}
                  animate={{ height: `${Math.max(10, (v / r.final) * 100)}%` }}
                  transition={{ duration: reduce ? 0 : 0.35 }}
                />
              ))}
            </div>
            <div className="mt-1 flex justify-between text-[0.72rem] text-white/55" aria-hidden>
              <span>Hoy</span>
              <span>Año {HORIZONTE}</span>
            </div>
            <p className="mt-3 border-t border-white/15 pt-3 text-[0.82rem] leading-relaxed text-white/70">
              <span className="font-semibold text-white">¿Qué es la plusvalía?</span> Es lo que sube de valor tu
              terreno con los años. Aquí calculamos {plusvalia}% al año, una estimación conservadora; no es una
              garantía.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            trackEvent("calculadora_lead", { titulo: defaults.titulo ?? "general" });
            openLead({
              title: "Te mandamos esta corrida",
              interes: defaults.titulo ?? "Lote con financiamiento",
              mensaje: resumen,
              descarga: { href: corridaHref, label: "Descargar mi corrida (PDF)" },
            });
          }}
          className="btn-accent mt-6 w-full justify-center !py-3.5 text-center"
        >
          Recibir mi corrida en PDF
        </button>
        <p className="mt-2 text-center text-[0.8rem] text-white/65">
          Ejercicio ilustrativo. Precios y disponibilidad los confirma un asesor.
        </p>
      </div>
    </div>
  );
}
