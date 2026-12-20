"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Carrusel del inicio. Usa el scroll horizontal nativo (scroll-snap), así en
// celular se desliza con el dedo sin librerías. Avanza solo hasta que la
// persona toca algo; después se queda quieto.
export default function HeroSlider({
  labels,
  footer,
  children,
}: {
  labels: string[];
  /** Compromisos de confianza: comparten renglón con los controles para no gastar altura. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const n = el.children.length;
    const idx = ((i % n) + n) % n;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: idx * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      if (!document.hidden) goTo(active + 1);
    }, 7000);
    return () => window.clearInterval(t);
  }, [auto, active, goTo]);

  const stop = () => setAuto(false);

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Mizar Credit de un vistazo"
      onPointerDown={stop}
      onKeyDown={stop}
      onFocusCapture={stop}
      onWheel={stop}
      className="flex flex-col"
    >
      <div ref={track} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
        {slides.map((s, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="lámina"
            aria-label={`${i + 1} de ${slides.length}: ${labels[i]}`}
            className="w-full shrink-0 snap-start"
          >
            {s}
          </div>
        ))}
      </div>

      {/* Celular: pestañas arriba de la lámina */}
      <div className="container-x order-first grid w-full gap-2 pt-[4.75rem] sm:hidden" style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}>
        {labels.map((l, i) => (
          <button
            key={l}
            type="button"
            aria-current={active === i ? "true" : undefined}
            onClick={() => goTo(i)}
            className={`min-h-11 cursor-pointer border-t-[3px] pb-1 pt-2.5 text-left text-[0.85rem] font-semibold leading-tight transition-colors ${
              active === i ? "border-accent text-white" : "border-white/20 text-white/60"
            }`}
          >
            <span className="mr-1.5 text-accent">{i + 1}</span>
            {l}
          </button>
        ))}
      </div>
      {footer && <div className="container-x pb-6 sm:hidden">{footer}</div>}

      {/* Escritorio: un solo renglón con los compromisos a la izquierda y los controles a la derecha */}
      <div className="container-x hidden w-full sm:block">
        <div className="flex items-center justify-between gap-6 border-t border-white/15 py-3.5">
          <div className="hidden min-w-0 lg:block">{footer}</div>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Lámina anterior"
              onClick={() => goTo(active - 1)}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white/25 text-white transition-colors hover:border-white/60"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {labels.map((l, i) => (
              <button
                key={l}
                type="button"
                aria-current={active === i ? "true" : undefined}
                onClick={() => goTo(i)}
                className={`cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-[0.9rem] font-semibold transition-colors ${
                  active === i ? "bg-white text-navy" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className={`mr-1.5 ${active === i ? "text-accent-dark" : "text-accent"}`}>{i + 1}</span>
                {l}
              </button>
            ))}
            <button
              type="button"
              aria-label="Lámina siguiente"
              onClick={() => goTo(active + 1)}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white/25 text-white transition-colors hover:border-white/60"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
