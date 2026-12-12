"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { CATEGORIAS, type Categoria } from "@/components/propiedades/data";
import { openLead } from "@/lib/ui-events";
import { trackEvent } from "@/lib/analytics";

// "Encuentra tu propiedad en 3 pasos": navegación guiada que se siente como un
// juego corto (opciones grandes, barra de progreso, resultado al final) y que
// termina en un listado filtrado o en un lead calificado.

type Perfil = "invertir" | "vivir" | "broker";
type Option<T> = { value: T; label: string; hint: string };

const PERFILES: Option<Perfil>[] = [
  { value: "invertir", label: "Quiero invertir", hint: "Plusvalía, descuento o renta" },
  { value: "vivir", label: "Busco dónde vivir", hint: "Casa lista o lote para construir" },
  { value: "broker", label: "Soy broker", hint: "Comparto comisión contigo" },
];

const QUE: Option<Categoria>[] = [
  { value: "desarrollo", label: "Lote con financiamiento", hint: "10% de enganche, hasta 10 años" },
  { value: "entrega-inmediata", label: "Casa lista", hint: "Entrega inmediata, llave en mano" },
  { value: "terreno", label: "Terreno o macrolote", hint: "Para construir o desarrollar" },
  { value: "cesion", label: "Con descuento", hint: "Cesiones de derechos, de contado" },
];

export type FinderCounts = Record<string, Record<string, number>>; // categoria -> estado -> n

export default function Finder({
  estados,
  counts,
}: {
  estados: { slug: string; name: string }[];
  counts: FinderCounts;
}) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [que, setQue] = useState<Categoria | null>(null);
  const [estado, setEstado] = useState<string | null>(null);

  // Solo se ofrecen estados con inventario en la categoría elegida (más "todo México").
  const estadosConInventario = useMemo(() => {
    const byEstado = que ? counts[que] ?? {} : {};
    return estados.filter((e) => (byEstado[e.slug] ?? 0) > 0);
  }, [que, counts, estados]);

  const resultados = useMemo(() => {
    if (!que) return 0;
    const byEstado = counts[que] ?? {};
    return estado ? byEstado[estado] ?? 0 : Object.values(byEstado).reduce((a, b) => a + b, 0);
  }, [que, estado, counts]);

  const cat = CATEGORIAS.find((c) => c.value === que);
  const done = step === 3;

  function next() {
    const s = step + 1;
    setStep(s);
    if (s === 3) trackEvent("finder_completo", { perfil, que, estado: estado ?? "todo" });
  }

  const card = (active: boolean) =>
    `flex w-full items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
      active ? "border-accent bg-accent-light" : "border-line bg-white hover:border-navy/30"
    }`;

  return (
    <div className="mx-auto max-w-3xl rounded-[2rem] border border-line bg-white p-5 shadow-card sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <p className="flex items-center gap-2 text-[0.8rem] font-semibold uppercase tracking-[0.14em] text-violet">
          <Sparkles className="h-4 w-4" /> {done ? "Listo" : `Paso ${step + 1} de 3`}
        </p>
        {step > 0 && !done && (
          <button type="button" onClick={() => setStep(step - 1)} className="flex items-center gap-1 text-[0.85rem] font-medium text-ink hover:text-navy">
            <ArrowLeft className="h-4 w-4" /> Atrás
          </button>
        )}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-track">
        <motion.div
          className="h-full rounded-full bg-accent"
          animate={{ width: `${((done ? 3 : step) / 3) * 100}%` }}
          transition={{ duration: reduce ? 0 : 0.4 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={reduce ? false : { opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -24 }}
          transition={{ duration: 0.25 }}
          className="mt-6"
        >
          {step === 0 && (
            <>
              <h3 className="text-[1.35rem] font-bold text-navy">¿Qué te trae a Mizar?</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                {PERFILES.map((o) => (
                  <button key={o.value} type="button" className={card(perfil === o.value)} onClick={() => { setPerfil(o.value); next(); }}>
                    <span>
                      <span className="block font-semibold text-navy">{o.label}</span>
                      <span className="mt-0.5 block text-[0.82rem] text-ink">{o.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h3 className="text-[1.35rem] font-bold text-navy">¿Qué estás buscando?</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {QUE.map((o) => (
                  <button key={o.value} type="button" className={card(que === o.value)} onClick={() => { setQue(o.value); setEstado(null); next(); }}>
                    <span>
                      <span className="block font-semibold text-navy">{o.label}</span>
                      <span className="mt-0.5 block text-[0.82rem] text-ink">{o.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 className="text-[1.35rem] font-bold text-navy">¿En qué estado?</h3>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => { setEstado(null); next(); }}
                  className="rounded-full border-2 border-navy bg-navy px-4 py-2.5 text-[0.88rem] font-semibold text-white"
                >
                  Todo México
                </button>
                {estadosConInventario.map((e) => (
                  <button
                    key={e.slug}
                    type="button"
                    onClick={() => { setEstado(e.slug); next(); }}
                    className="rounded-full border-2 border-line px-4 py-2.5 text-[0.88rem] font-semibold text-navy hover:border-accent"
                  >
                    {e.name}
                    <span className="ml-1.5 text-ink/60">{counts[que!]?.[e.slug]}</span>
                  </button>
                ))}
              </div>
              {estadosConInventario.length === 0 && (
                <p className="mt-4 text-[0.88rem] text-ink">
                  Estamos cargando inventario de esta categoría. Un asesor te puede compartir opciones que aún no están publicadas.
                </p>
              )}
            </>
          )}

          {done && cat && (
            <div className="text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white">
                <Check className="h-7 w-7" />
              </span>
              <h3 className="mt-4 text-[1.5rem] font-bold text-navy">
                {resultados > 0
                  ? `Tenemos ${resultados} ${resultados === 1 ? "opción" : "opciones"} para ti`
                  : "Te armamos opciones a la medida"}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-[0.95rem] text-ink">
                {cat.label}
                {estado ? ` en ${estados.find((e) => e.slug === estado)?.name}` : " en todo México"}.
                {perfil === "broker" ? " Te compartimos fichas y comisión." : ""}
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                {resultados > 0 && (
                  <button
                    type="button"
                    className="btn-primary !py-3.5"
                    onClick={() => router.push(`${cat.href}${estado ? `?estado=${estado}` : ""}`)}
                  >
                    Ver {resultados === 1 ? "la opción" : "las opciones"} <ArrowRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  className="btn-accent !py-3.5"
                  onClick={() =>
                    openLead({
                      title: "Te mandamos opciones por WhatsApp",
                      interes: cat.label,
                      mensaje: `Perfil: ${PERFILES.find((p) => p.value === perfil)?.label}. Busco: ${cat.label}${
                        estado ? ` en ${estados.find((e) => e.slug === estado)?.name}` : ""
                      }.`,
                    })
                  }
                >
                  Que un asesor me mande opciones
                </button>
              </div>
              <button type="button" onClick={() => { setStep(0); setPerfil(null); setQue(null); setEstado(null); }} className="mt-5 text-[0.85rem] font-medium text-ink underline underline-offset-4 hover:text-navy">
                Empezar de nuevo
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
