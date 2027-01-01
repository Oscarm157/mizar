"use client";

import { useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { LOTES_LOS_VENADOS, type Lote } from "@/lib/los-venados";
import { formatMoney } from "@/components/propiedades/data";
import { openLead } from "@/lib/ui-events";

const RATIO = 5600 / 10550; // alto / ancho de la imagen del plano
const MAX = 8;

/** Evento que escucha la calculadora para cargar el lote elegido en el plano. */
export const EVENTO_LOTE = "mizar:lote";

type Vista = { k: number; x: number; y: number }; // escala y desplazamiento en px

/**
 * Plano de lotificación navegable: se acerca con los botones, con dos dedos o
 * con doble toque, se arrastra y al tocar un lote muestra manzana, número, m² y
 * precio. La disponibilidad no viene en el plano: la confirma un asesor.
 */
export default function PlanoLotes({ precioHab = 250, precioCom = 350 }: { precioHab?: number; precioCom?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [v, setV] = useState<Vista>({ k: 1, x: 0, y: 0 });
  const [sel, setSel] = useState<Lote | null>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef<{ movio: boolean; dist: number; v: Vista; cx: number; cy: number } | null>(null);

  const limitar = (n: Vista): Vista => {
    const el = box.current;
    if (!el) return n;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const k = Math.min(MAX, Math.max(1, n.k));
    return { k, x: Math.min(0, Math.max(w - w * k, n.x)), y: Math.min(0, Math.max(h - h * k, n.y)) };
  };

  // Acerca o aleja manteniendo fijo el punto (px, py) del recuadro.
  const zoom = (factor: number, px?: number, py?: number) =>
    setV((a) => {
      const el = box.current;
      if (!el) return a;
      const cx = px ?? el.clientWidth / 2;
      const cy = py ?? el.clientHeight / 2;
      const k = Math.min(MAX, Math.max(1, a.k * factor));
      const r = k / a.k;
      return limitar({ k, x: cx - (cx - a.x) * r, y: cy - (cy - a.y) * r });
    });

  function tocar(px: number, py: number) {
    const el = box.current;
    if (!el) return;
    // Con el plano completo los lotes miden unos pixeles: el primer toque acerca.
    if (v.k < 2.2) return zoom(3.2 / v.k, px, py);
    const fx = ((px - v.x) / (el.clientWidth * v.k)) * 100;
    const fy = ((py - v.y) / (el.clientHeight * v.k)) * 100;
    let mejor: Lote | null = null;
    let d = Infinity;
    for (const l of LOTES_LOS_VENADOS) {
      const dd = (l.x - fx) ** 2 + ((l.y - fy) * RATIO) ** 2;
      if (dd < d) {
        d = dd;
        mejor = l;
      }
    }
    setSel(mejor && Math.sqrt(d) < 1.6 ? mejor : null);
  }

  const local = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  function onDown(e: React.PointerEvent) {
    box.current?.setPointerCapture(e.pointerId);
    dedos.current.set(e.pointerId, local(e));
    const p = [...dedos.current.values()];
    gesto.current = {
      movio: false,
      dist: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0,
      v,
      cx: p.reduce((s, q) => s + q.x, 0) / p.length,
      cy: p.reduce((s, q) => s + q.y, 0) / p.length,
    };
  }

  function onMove(e: React.PointerEvent) {
    if (!dedos.current.has(e.pointerId) || !gesto.current) return;
    dedos.current.set(e.pointerId, local(e));
    const g = gesto.current;
    const p = [...dedos.current.values()];
    const cx = p.reduce((s, q) => s + q.x, 0) / p.length;
    const cy = p.reduce((s, q) => s + q.y, 0) / p.length;
    if (Math.hypot(cx - g.cx, cy - g.cy) > 6) g.movio = true;
    if (p.length > 1 && g.dist) {
      g.movio = true;
      const k = Math.min(MAX, Math.max(1, (g.v.k * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) / g.dist));
      const r = k / g.v.k;
      setV(limitar({ k, x: cx - (g.cx - g.v.x) * r, y: cy - (g.cy - g.v.y) * r }));
    } else if (g.movio && g.v.k > 1) {
      setV(limitar({ k: g.v.k, x: g.v.x + cx - g.cx, y: g.v.y + cy - g.cy }));
    }
  }

  function onUp(e: React.PointerEvent) {
    const g = gesto.current;
    const p = dedos.current.get(e.pointerId);
    const unDedo = dedos.current.size === 1;
    dedos.current.delete(e.pointerId);
    if (dedos.current.size) {
      // Queda un dedo: el arrastre sigue desde donde está.
      const q = [...dedos.current.values()][0];
      gesto.current = { movio: true, dist: 0, v, cx: q.x, cy: q.y };
      return;
    }
    gesto.current = null;
    if (g && !g.movio && unDedo && p) tocar(p.x, p.y);
  }

  const comercial = sel?.manzana === 1;
  const precioM2 = comercial ? precioCom : precioHab;
  const total = sel ? sel.m2 * precioM2 : 0;
  const mensual = (total * 0.9) / 120;
  const usd = (n: number) => formatMoney(Math.round(n), "USD");

  return (
    <div>
      <div
        ref={box}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="application"
        aria-label="Plano de lotificación de Los Venados. Selecciónalo para acercarlo y elegir un lote."
        className="relative aspect-[10550/5600] w-full select-none overflow-hidden rounded-2xl border-2 border-line bg-white"
        style={{ touchAction: v.k > 1 ? "none" : "pan-y", cursor: v.k > 1 ? "grab" : "zoom-in" }}
      >
        <div
          className="absolute left-0 top-0"
          // Se agranda el contenedor (no scale) para que el navegador pinte la imagen nítida.
          style={{ width: `${v.k * 100}%`, height: `${v.k * 100}%`, transform: `translate(${v.x}px, ${v.y}px)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- imagen grande que se escala a mano; next/image la reduciría */}
          <img
            src="/img/los-venados/lotificacion-grande.webp"
            alt="Plano de lotificación de Los Venados"
            draggable={false}
            loading="lazy"
            className="pointer-events-none h-full w-full"
          />
          {sel && (
            <span
              aria-hidden
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-navy bg-accent/30"
              style={{
                left: `${sel.x}%`,
                top: `${sel.y}%`,
                width: 44,
                height: 44,
                borderWidth: 3,
                borderStyle: "solid",
              }}
            />
          )}
        </div>

        <div className="absolute right-2.5 top-2.5 flex flex-col overflow-hidden rounded-xl border-2 border-line bg-white shadow-card-sm">
          <button type="button" aria-label="Acercar" onPointerDown={(e) => e.stopPropagation()} onClick={() => zoom(1.6)} className="grid h-10 w-10 place-items-center text-navy hover:bg-surface">
            <Plus className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Alejar" onPointerDown={(e) => e.stopPropagation()} onClick={() => zoom(1 / 1.6)} className="grid h-10 w-10 place-items-center border-t-2 border-line text-navy hover:bg-surface">
            <Minus className="h-5 w-5" />
          </button>
          <button type="button" aria-label="Ver el plano completo" onPointerDown={(e) => e.stopPropagation()} onClick={() => setV({ k: 1, x: 0, y: 0 })} className="grid h-10 w-10 place-items-center border-t-2 border-line text-navy hover:bg-surface">
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {v.k === 1 && (
          <p className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg bg-navy/90 px-3 py-1.5 text-[0.8rem] font-medium text-white">
            Selecciona el plano para acercarlo
          </p>
        )}
      </div>

      <div className="mt-3 rounded-2xl border-2 border-line bg-white p-4 sm:p-5" aria-live="polite">
        {sel ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[0.82rem] font-semibold text-accent-dark">{comercial ? "Lote comercial" : "Lote habitacional"}</p>
              <p className="font-display text-[1.3rem] font-bold leading-tight text-navy">
                Manzana {sel.manzana}, lote {sel.lote}
              </p>
              <p className="mt-1 text-[0.95rem] text-ink">
                {sel.m2} m² × {usd(precioM2)} = <strong className="text-navy">{usd(total)} USD</strong>. Con 10% de enganche:{" "}
                <strong className="text-navy">{usd(mensual)} USD al mes</strong> a 120 meses.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <button
                type="button"
                className="btn-accent"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent(EVENTO_LOTE, { detail: `${sel.manzana}-${sel.lote}` }));
                  document.getElementById("calculadora")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Calcular este lote
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() =>
                  openLead({
                    title: `Manzana ${sel.manzana}, lote ${sel.lote}`,
                    interes: "Desarrollos",
                    mensaje: `Quiero saber si está disponible el lote ${sel.lote} de la manzana ${sel.manzana} de Los Venados (${sel.m2} m²).`,
                  })
                }
              >
                ¿Está disponible?
              </button>
            </div>
          </div>
        ) : (
          <p className="text-[0.95rem] leading-relaxed text-ink">
            <strong className="text-navy">Acerca el plano y selecciona un lote</strong> para ver su tamaño, precio y mensualidad. La
            disponibilidad la confirma un asesor.
          </p>
        )}
      </div>
    </div>
  );
}
