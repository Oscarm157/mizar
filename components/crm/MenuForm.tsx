"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { guardarMenu } from "@/app/admin/(panel)/configuracion/actions";
import { MENU_CRM, ordenMenu, type CrmConfig } from "@/lib/crm-config-shared";
import { BarraGuardar, Interruptor } from "./Interruptor";

const flecha =
  "grid size-11 cursor-pointer place-items-center rounded-lg border-2 border-navy/25 bg-white text-navy hover:border-navy/50 disabled:cursor-default disabled:opacity-35 disabled:hover:border-navy/25";

export function MenuForm({ inicial, tareaAuto }: { inicial: CrmConfig["menu"]; tareaAuto: boolean }) {
  const [guardado, setGuardado] = useState({ orden: ordenMenu(inicial.orden), ocultos: inicial.ocultos });
  const [m, setM] = useState(guardado);
  const [tareaActiva, setTareaActiva] = useState(tareaAuto);
  // Al ocultar "Mis tareas" se propone apagar también la regla que las crea.
  const [apagar, setApagar] = useState(true);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const cambios = m.orden.join() !== guardado.orden.join() || [...m.ocultos].sort().join() !== [...guardado.ocultos].sort().join();

  const cambiar = (x: typeof m) => {
    setMsg(null);
    setM(x);
  };
  const mover = (i: number, d: number) => {
    const o = [...m.orden];
    [o[i], o[i + d]] = [o[i + d], o[i]];
    cambiar({ ...m, orden: o });
  };
  const apagaRegla = tareaActiva && apagar && m.ocultos.includes("tareas") && !guardado.ocultos.includes("tareas");
  const guardar = () =>
    start(async () => {
      const res = await guardarMenu(m, apagaRegla).catch(() => ({ error: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo." }));
      if (res.error) return setMsg({ ok: false, text: res.error });
      setGuardado(m);
      if (apagaRegla) setTareaActiva(false);
      setMsg({ ok: true, text: "Menú guardado para todo el equipo." });
    });

  return (
    <div className="max-w-3xl">
      <ol className="divide-y-2 divide-navy/15 overflow-hidden rounded-2xl border-2 border-navy/25 bg-white">
        {m.orden.map((k, i) => {
          const s = MENU_CRM.find((x) => x.key === k)!;
          const visible = !m.ocultos.includes(k);
          return (
            <li key={k} className="px-4 py-3 sm:px-5">
              <div className="flex items-center gap-x-3 sm:gap-x-4">
                <div className="flex gap-1.5">
                  <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Subir ${s.label}`} className={flecha}>
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" onClick={() => mover(i, 1)} disabled={i === m.orden.length - 1} aria-label={`Bajar ${s.label}`} className={flecha}>
                    <ArrowDown className="size-4" />
                  </button>
                </div>
                <p className={`min-w-0 flex-1 leading-snug text-[15.5px] font-semibold ${visible ? "text-navy" : "text-ink"}`}>{s.label}</p>
                {s.fija ? (
                  <span className="text-[14px] text-ink sm:w-[7.6rem]">Fija</span>
                ) : (
                  <Interruptor
                    compacto
                    on={visible}
                    textos={["Visible", "Oculta"]}
                    label={`Mostrar ${s.label}`}
                    onChange={(v) => cambiar({ ...m, ocultos: v ? m.ocultos.filter((x) => x !== k) : [...m.ocultos, k] })}
                  />
                )}
              </div>
              {k === "tareas" && !visible && tareaActiva && !guardado.ocultos.includes("tareas") && (
                <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-lg bg-surface px-3 py-2.5 text-[14px] leading-snug text-navy">
                  <input type="checkbox" checked={apagar} onChange={(e) => setApagar(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[#011F5B]" />
                  Dejar de crear la tarea “Primer contacto” con cada lead nuevo
                </label>
              )}
            </li>
          );
        })}
      </ol>
      <BarraGuardar cambios={cambios} pending={pending} msg={msg} guardar={guardar} descartar={() => cambiar(guardado)} />
    </div>
  );
}
