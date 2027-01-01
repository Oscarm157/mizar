"use client";

import { useState, useSyncExternalStore } from "react";
import { LogoMark } from "@/components/Logo";
import { nombreSello, POSICIONES, type Posicion, type Sello } from "@/lib/marca-foto";

const LLAVE = "mizar-logo-fotos";
const INICIAL = "ad";

const leer = () => {
  try {
    const v = localStorage.getItem(LLAVE) ?? "";
    return /^(ad|ai|bd|bi|centro)(-icono)?$/.test(v) ? v : INICIAL;
  } catch {
    return INICIAL;
  }
};
const suscribir = (f: () => void) => {
  window.addEventListener(LLAVE, f);
  return () => window.removeEventListener(LLAVE, f);
};

/** Qué logo y dónde se recuerda en el navegador; siempre empieza activado para que no se olvide. */
export function useLogoFotos() {
  const [activo, setActivo] = useState(true);
  const guardado = useSyncExternalStore(suscribir, leer, () => INICIAL);
  const posicion = guardado.replace("-icono", "") as Posicion;
  const icono = guardado.endsWith("-icono");
  const elegir = (p: Posicion, i: boolean) => {
    try {
      localStorage.setItem(LLAVE, i ? `${p}-icono` : p);
    } catch {}
    window.dispatchEvent(new Event(LLAVE));
  };
  return { activo, setActivo, posicion, icono, elegir, sello: (activo ? guardado : "") as Sello };
}

const LUGAR: Record<Posicion, string> = {
  ai: "left-1.5 top-1.5",
  ad: "right-1.5 top-1.5",
  bi: "bottom-1.5 left-1.5",
  bd: "bottom-1.5 right-1.5",
  centro: "left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-60",
};

/** El logo en chico; las medidas van en em para usarlo en cualquier tamaño. */
function Mini({ icono, className = "" }: { icono: boolean; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex items-center gap-[.25em] leading-none ${className}`}>
      <LogoMark className={icono ? "size-[1.7em]" : "size-[1.3em]"} />
      {!icono && (
        <span className="flex flex-col text-left">
          <span className="font-bold tracking-[-0.04em]">mizar</span>
          <span className="text-[.48em] font-medium">Credit</span>
        </span>
      )}
    </span>
  );
}

const opcion = (on: boolean) =>
  `cursor-pointer rounded-lg border-2 transition-colors disabled:cursor-not-allowed ${on ? "border-navy bg-brand-light font-semibold text-navy" : "border-line bg-white text-ink hover:border-navy/40"}`;

export default function LogoFotos({ logo, disabled, marco, ayuda, children }: { logo: ReturnType<typeof useLogoFotos>; disabled?: boolean; marco?: boolean; ayuda: string; children?: React.ReactNode }) {
  const { activo, setActivo, posicion, icono, elegir } = logo;
  const [abierto, setAbierto] = useState(false); // solo cuenta en celular
  const ver = abierto ? "grid" : "hidden @md:grid";
  return (
    <div className={`@container ${marco ? "rounded-2xl border-2 border-line bg-white p-5" : ""}`}>
      <div className="grid gap-3 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] @3xl:items-center @3xl:gap-6">
        <div className="grid gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={activo}
            disabled={disabled}
            onClick={() => setActivo(!activo)}
            className="flex w-full cursor-pointer items-center justify-between gap-4 text-left disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              <span className="block text-[15px] font-semibold text-navy">Agregar el logo de Mizar a las fotos</span>
              <span className="mt-0.5 block text-[14px] leading-snug text-ink">
                {activo ? `${ayuda} Desactiva esta opción si las fotos ya incluyen un logo.` : "Desactivado: las fotos se suben tal como están."}
              </span>
            </span>
            <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${activo ? "bg-emerald-700" : "bg-slate-400"}`}>
              <span className={`absolute left-1 top-1 size-5 rounded-full bg-white transition-transform ${activo ? "translate-x-5" : ""}`} />
            </span>
          </button>
          {activo && !abierto && (
            <div className="flex items-center justify-between gap-3 rounded-lg bg-surface py-1.5 pl-3 pr-1.5 @md:hidden">
              <span className="text-[14px] font-medium text-navy">{nombreSello(logo.sello)}</span>
              <button type="button" disabled={disabled} onClick={() => setAbierto(true)} className="min-h-11 cursor-pointer rounded-lg border-2 border-line bg-white px-4 text-[14px] font-semibold text-navy">
                Cambiar
              </button>
            </div>
          )}
          {activo && (
            <div role="radiogroup" aria-label="Versión del logo" className={`${ver} grid-cols-2 gap-2`}>
              <p className="col-span-2 text-[14px] font-semibold text-navy">Versión del logo</p>
              {[false, true].map((i) => (
                <button key={String(i)} type="button" role="radio" aria-checked={icono === i} disabled={disabled} onClick={() => elegir(posicion, i)} className={`flex min-h-12 flex-col items-center justify-center gap-1 px-2 py-2 text-[14px] @sm:flex-row @sm:gap-3 ${opcion(icono === i)}`}>
                  <Mini icono={i} className="text-[17px] text-navy" />
                  {i ? "Icono" : "Logotipo"}
                </button>
              ))}
            </div>
          )}
        </div>
        {activo && (
          <div role="radiogroup" aria-label="Posición del logo" className={`${ver} grid-cols-2 gap-2 @md:grid-cols-5`}>
            <p className="col-span-full text-[14px] font-semibold text-navy">Posición en la foto</p>
            {POSICIONES.map((s) => (
              <button
                key={s.value}
                type="button"
                role="radio"
                aria-checked={posicion === s.value}
                disabled={disabled}
                onClick={() => elegir(s.value, icono)}
                className={`flex flex-col gap-1.5 p-1.5 text-center text-[14px] leading-tight ${s.value === "centro" ? "max-@md:col-span-2" : ""} ${opcion(posicion === s.value)}`}
              >
                <span className={`relative block w-full ${s.value === "centro" ? "aspect-[3/1] @md:aspect-[3/2]" : "aspect-[3/2]"} overflow-hidden rounded bg-[url(/img/ejemplo-logo.webp)] bg-cover bg-center text-white`}>
                  <Mini icono={icono} className={`absolute ${LUGAR[s.value]} ${s.value === "centro" ? "text-[17px]" : "text-[10px]"}`} />
                </span>
                <span className="grid flex-1 place-items-center">{s.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
