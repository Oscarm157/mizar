"use client";

import { useEffect } from "react";

/** Interruptor de encendido y apagado con su estado escrito. */
export function Interruptor({ on, onChange, label, textos = ["Activa", "Inactiva"], compacto, textoAntes, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; textos?: [string, string]; /** Sin texto en celular. */ compacto?: boolean; /** Texto a la izquierda, para alinear el interruptor al borde derecho. */ textoAntes?: boolean; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      disabled={disabled}
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 disabled:opacity-60 ${textoAntes ? "flex-row-reverse" : ""}`}
    >
      <span className={`relative h-6 w-11 rounded-full transition-colors ${on ? "bg-[#15803d]" : "bg-[#7c889e]"}`}>
        <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`} />
      </span>
      <span className={`w-[4.2rem] ${textoAntes ? "text-right" : "text-left"} ${compacto ? "max-sm:hidden" : ""} text-[14px] font-semibold ${on ? "text-[#15803d]" : "text-ink"}`}>{on ? textos[0] : textos[1]}</span>
    </button>
  );
}

/** Avisa antes de salir con cambios pendientes, sea por un enlace del panel o al cerrar la página. */
export function useAvisoSalir(cambios: boolean, texto = "Hay cambios sin guardar. ¿Deseas salir sin guardarlos?") {
  useEffect(() => {
    if (!cambios) return;
    const cerrar = (e: BeforeUnloadEvent) => e.preventDefault();
    const enlace = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank" || e.metaKey || e.ctrlKey) return;
      if (!window.confirm(texto)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", cerrar);
    document.addEventListener("click", enlace, true);
    return () => {
      window.removeEventListener("beforeunload", cerrar);
      document.removeEventListener("click", enlace, true);
    };
  }, [cambios, texto]);
}

/** Barra que aparece abajo solo cuando hay cambios sin guardar o un resultado que avisar. */
export function BarraGuardar({ cambios, pending, msg, falta = null, guardar, descartar }: { cambios: boolean; pending: boolean; msg: { ok: boolean; text: string } | null; /** Dato que falta para poder guardar. */ falta?: string | null; guardar: () => void; descartar: () => void }) {
  useAvisoSalir(cambios);

  if (!cambios && !msg) return null;
  return (
    <div className="sticky bottom-3 z-20 mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border-2 border-navy bg-white px-5 py-3.5 shadow-lg">
      <p role="status" className={`min-w-0 flex-1 basis-56 text-[14.5px] font-semibold ${msg ? (msg.ok ? "text-[#15803d]" : "text-[#be123c]") : falta ? "text-[#be123c]" : "text-navy"}`}>
        {msg ? msg.text : (falta ?? "Hay cambios sin guardar.")}
      </p>
      {cambios && (
        <div className="flex gap-2">
          <button type="button" onClick={descartar} disabled={pending} className="h-11 rounded-lg border-2 border-navy/25 bg-white px-4 text-[14px] font-semibold text-navy hover:border-navy/50 disabled:opacity-60">
            Descartar
          </button>
          <button type="button" onClick={guardar} disabled={pending || Boolean(falta)} className="btn-primary h-11 px-5 disabled:opacity-60">
            {pending ? "Guardando..." : "Guardar cambios"}
          </button>
        </div>
      )}
    </div>
  );
}
