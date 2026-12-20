"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Carrusel del inicio. Usa el scroll horizontal nativo (scroll-snap), así en
// celular se desliza con el dedo sin librerías. Avanza solo hasta que la
// persona toca algo; después se queda quieto.
export default function HeroSlider({ labels, children }: { labels: string[]; children: ReactNode }) {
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

      <div className="container-x order-first flex w-full items-center gap-3 pt-[4.75rem] sm:order-none sm:pb-7 sm:pt-0 lg:pb-9">
        <button
          type="button"
          aria-label="Lámina anterior"
          onClick={() => goTo(active - 1)}
          className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white/25 text-white transition-colors hover:border-white/60 sm:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="grid flex-1 gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}>
          {labels.map((l, i) => (
            <button
              key={l}
              type="button"
              aria-current={active === i ? "true" : undefined}
              onClick={() => goTo(i)}
              className={`cursor-pointer min-h-11 border-t-[3px] pb-1 pt-2.5 text-left text-[0.85rem] font-semibold leading-tight transition-colors sm:text-[0.95rem] ${
                active === i ? "border-accent text-white" : "border-white/20 text-white/60 hover:border-white/45 hover:text-white"
              }`}
            >
              <span className="mr-1.5 text-accent">{i + 1}</span>
              {l}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-label="Lámina siguiente"
          onClick={() => goTo(active + 1)}
          className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-white/25 text-white transition-colors hover:border-white/60 sm:inline-flex"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
