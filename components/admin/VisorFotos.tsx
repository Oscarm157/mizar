"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Loader2, Star, X } from "lucide-react";
import { nombreSello, POSICIONES, selloDe, type Sello } from "@/lib/marca-foto";
import type { DraftPhoto } from "./propertyDraft";

type Props = {
  photos: DraftPhoto[];
  actual: string;
  onVer: (id: string) => void;
  onPortada: (id: string) => void;
  onCerrar: () => void;
  /** Fotos que se están subiendo o cambiando. */
  ocupadas: Set<string>;
  onLogo: (id: string, sello: Sello) => void;
};

/** Las fotos de la propiedad en grande: se recorren con flechas o deslizando, y ahí mismo se elige la portada. */
export default function VisorFotos({ photos, actual, onVer, onPortada, onCerrar, ocupadas, onLogo }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const tira = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const i = Math.max(0, photos.findIndex((p) => p.id === actual));
  const foto = photos[i];
  const varias = photos.length > 1;
  const mueve = (d: number) => varias && onVer(photos[(i + d + photos.length) % photos.length].id);

  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    teclas.current = (e) => {
      // En la lista del logo las flechas cambian la opción, no la foto.
      if (e.target instanceof HTMLSelectElement && e.key.startsWith("Arrow")) return;
      if (e.key === "Escape") onCerrar();
      else if (e.key === "ArrowRight") mueve(1);
      else if (e.key === "ArrowLeft") mueve(-1);
      else if (e.key === "Tab" && caja.current) {
        const f = caja.current.querySelectorAll<HTMLElement>("button:not([disabled]), select:not([disabled])");
        const act = document.activeElement;
        if (e.shiftKey && (act === f[0] || act === caja.current)) f[f.length - 1].focus();
        else if (!e.shiftKey && act === f[f.length - 1]) f[0].focus();
        else return;
      } else return;
      e.preventDefault();
    };
  });

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    caja.current?.focus();
    const t = (e: KeyboardEvent) => teclas.current(e);
    document.addEventListener("keydown", t);
    return () => {
      document.removeEventListener("keydown", t);
      document.body.style.overflow = overflow;
      antes?.focus();
    };
  }, []);

  // La miniatura de la foto abierta siempre queda a la vista.
  useEffect(() => {
    const t = tira.current;
    const el = t?.querySelector<HTMLElement>("[aria-current]");
    if (t && el) t.scrollTo({ left: el.offsetLeft - (t.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [actual]);

  if (!foto) return null;

  const flecha = "absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-white text-navy shadow-lg transition-colors hover:bg-brand-light";

  return createPortal(
    <div
      ref={caja}
      role="dialog"
      aria-modal="true"
      aria-label={`Foto ${i + 1} de ${photos.length}`}
      tabIndex={-1}
      className="fixed inset-0 z-[100] flex flex-col bg-[#00102b] text-white outline-none"
    >
      <div className="flex shrink-0 items-center gap-3 px-4 py-3 sm:px-6">
        <p className="min-w-0 truncate text-[15px] font-semibold" aria-live="polite">
          Foto {i + 1} de {photos.length}
          {foto.caption && <span className="font-normal text-white/80"> · {foto.caption}</span>}
        </p>
        <button type="button" onClick={onCerrar} className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border-2 border-white/40 px-4 text-[15px] font-semibold transition-colors hover:border-white">
          <X className="size-5" /> Cerrar
        </button>
      </div>

      <div
        className="relative min-h-0 flex-1 sm:mx-6"
        onTouchStart={(e) => {
          toque.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }}
        onTouchEnd={(e) => {
          const t = toque.current;
          toque.current = null;
          if (!t) return;
          const dx = e.changedTouches[0].clientX - t.x;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - t.y)) mueve(dx < 0 ? 1 : -1);
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- se ve la foto original, también antes de terminar de subir */}
        <img key={foto.id} src={foto.src} alt={foto.caption || `Foto ${i + 1}`} draggable={false} className="absolute inset-0 size-full object-contain" />
        {ocupadas.has(foto.id) && (
          <span role="status" className="absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 whitespace-nowrap rounded-lg bg-navy px-5 py-3 text-[15px] font-semibold shadow-lg">
            <Loader2 className="size-5 animate-spin" /> Guardando la foto…
          </span>
        )}
        {varias && (
          <>
            <button type="button" onClick={() => mueve(-1)} aria-label="Foto anterior" className={`${flecha} left-3`}>
              <ChevronLeft className="size-7" />
            </button>
            <button type="button" onClick={() => mueve(1)} aria-label="Foto siguiente" className={`${flecha} right-3`}>
              <ChevronRight className="size-7" />
            </button>
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
        <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => !foto.isCover && onPortada(foto.id)}
          aria-pressed={foto.isCover}
          className={`inline-flex min-h-12 items-center gap-2.5 rounded-lg border-2 px-6 text-[16px] font-semibold transition-colors ${
            foto.isCover ? "cursor-default border-white/40 text-white" : "border-white bg-white text-navy hover:bg-brand-light"
          }`}
        >
          <Star className={`size-5 ${foto.isCover ? "fill-current" : ""}`} />
          {foto.isCover ? "Esta es la portada" : "Elegir como portada"}
        </button>
        <label className="inline-flex items-center gap-2.5 text-[16px] font-semibold">
          Logo
          <select
            value={selloDe(foto.src)}
            disabled={ocupadas.has(foto.id)}
            onChange={(e) => onLogo(foto.id, e.target.value as Sello)}
            className="h-12 max-w-64 cursor-pointer rounded-lg bg-white px-3 text-[16px] font-medium text-navy disabled:opacity-60"
          >
            <option value="">Sin logo agregado</option>
            {(["", "-icono"] as const).map((tipo) => (
              <optgroup key={tipo} label={tipo ? "Icono" : "Logotipo"}>
                {POSICIONES.map((x) => {
                  const v: Sello = `${x.value}${tipo}`;
                  return <option key={v} value={v}>{nombreSello(v)}</option>;
                })}
              </optgroup>
            ))}
          </select>
        </label>
        </div>
        {varias && (
          <div ref={tira} className="relative flex max-w-full gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
            {photos.map((p, n) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onVer(p.id)}
                aria-label={`Ver foto ${n + 1}${p.isCover ? ", portada" : ""}`}
                aria-current={n === i || undefined}
                className={`relative h-14 w-[74px] shrink-0 overflow-hidden rounded-md outline-offset-2 transition-opacity ${n === i ? "outline-[3px] outline-white" : "opacity-60 hover:opacity-100"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.src} alt="" draggable={false} className="size-full object-cover" />
                {p.isCover && (
                  <span className="absolute left-1 top-1 grid size-5 place-items-center rounded bg-navy">
                    <Star className="size-3 fill-current" />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
