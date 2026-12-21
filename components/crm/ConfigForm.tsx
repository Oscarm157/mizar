"use client";

import { useState, useTransition } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { guardarConfig } from "@/app/admin/(panel)/configuracion/actions";
import { MODOS, type CrmConfig, type ModoAsignacion } from "@/lib/crm-config-shared";

type Persona = { id: string; name: string; rol: string };

const card = "rounded-2xl border-2 border-navy/25 bg-white";
const head = "border-b-2 border-navy/20 bg-surface px-5 py-3 rounded-t-[14px]";
const h2 = "font-display text-[16px] font-semibold text-navy";
const sub = "mt-0.5 text-[13px] text-ink";
const sel =
  "h-10 rounded-lg border-2 border-navy/25 bg-white px-3 text-[14px] text-navy outline-none focus:border-navy";

export function ConfigForm({ inicial, equipo }: { inicial: CrmConfig; equipo: Persona[] }) {
  const [modo, setModo] = useState<ModoAsignacion>(inicial.asignacion.modo);
  const [personaId, setPersonaId] = useState(inicial.asignacion.personaId ?? "");
  const [participantes, setParticipantes] = useState<string[]>(inicial.asignacion.participantes);
  const [zonas, setZonas] = useState(inicial.zonas);
  const [tareaActiva, setTareaActiva] = useState(inicial.tareaAuto.activa);
  const [horas, setHoras] = useState(inicial.tareaAuto.horas);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const reparto = modo === "turnos" || modo === "equilibrado" || modo === "aleatorio";
  const toggle = (id: string) =>
    setParticipantes((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const guardar = () =>
    start(async () => {
      setMsg(null);
      const res = await guardarConfig({
        asignacion: { modo, personaId: personaId || null, participantes },
        zonas: zonas.filter((z) => z.texto.trim() && z.userId),
        tareaAuto: { activa: tareaActiva, horas },
      });
      setMsg(res.error ? { ok: false, text: res.error } : { ok: true, text: "Cambios guardados. Aplican desde el siguiente lead." });
    });

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className={`${card} xl:row-span-2`}>
        <div className={head}>
          <h2 className={h2}>1. ¿A quién se asigna un lead nuevo?</h2>
          <p className={sub}>Quien lo recibe lo ve en “Mis tareas” y en sus leads. Un administrador siempre puede reasignarlo.</p>
        </div>
        <div className="space-y-2 p-5">
          {MODOS.map((m) => {
            const on = modo === m.value;
            return (
              <div key={m.value} className={`rounded-xl border-2 ${on ? "border-navy bg-brand-light/40" : "border-navy/15"}`}>
                <label className="flex cursor-pointer items-start gap-3 px-4 py-3">
                  <input
                    type="radio"
                    name="modo"
                    checked={on}
                    onChange={() => setModo(m.value)}
                    className="mt-1 size-4 accent-[#011F5B]"
                  />
                  <span>
                    <span className="block text-[14.5px] font-semibold text-navy">{m.label}</span>
                    <span className="block text-[13px] text-ink">{m.hint}</span>
                  </span>
                </label>
                {on && m.value === "persona" && (
                  <div className="border-t border-navy/15 px-4 py-3">
                    <select value={personaId} onChange={(e) => setPersonaId(e.target.value)} className={`${sel} w-full sm:w-auto`} aria-label="Persona que recibe los leads">
                      <option value="">Elige a la persona</option>
                      {equipo.map((u) => (
                        <option key={u.id} value={u.id}>{u.name} ({u.rol})</option>
                      ))}
                    </select>
                  </div>
                )}
                {on && reparto && (
                  <div className="border-t border-navy/15 px-4 py-3">
                    <p className="mb-2 text-[13px] font-semibold text-navy">¿Quiénes participan en el reparto?</p>
                    <div className="flex flex-wrap gap-2">
                      {equipo.map((u) => {
                        const c = participantes.includes(u.id);
                        return (
                          <label
                            key={u.id}
                            className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 px-3 py-2 text-[13.5px] ${
                              c ? "border-navy bg-navy text-white" : "border-navy/25 bg-white text-navy"
                            }`}
                          >
                            <input type="checkbox" checked={c} onChange={() => toggle(u.id)} className="sr-only" />
                            {c && <Check className="size-3.5" strokeWidth={3} />}
                            <span className="font-semibold">{u.name}</span>
                            <span className={c ? "text-white/75" : "text-ink"}>{u.rol}</span>
                          </label>
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[12.5px] text-ink">
                      Un administrador también puede atender leads: márcalo aquí. Quien no esté marcado no recibe leads automáticos.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className={card}>
        <div className={head}>
          <h2 className={h2}>2. Reglas por zona</h2>
          <p className={sub}>
            Tienen prioridad sobre el reparto de arriba. Si la ubicación que escribió el lead o la propiedad que consultó menciona la zona, el lead va directo a ese asesor.
          </p>
        </div>
        <div className="space-y-2.5 p-5">
          {zonas.length === 0 && <p className="text-[13.5px] text-ink">Sin reglas por zona. Ejemplo: “Cancún, Quintana Roo” → el asesor de esa plaza.</p>}
          {zonas.map((z, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <input
                value={z.texto}
                onChange={(e) => setZonas((zs) => zs.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)))}
                placeholder="Zona (ej. Cancún, Quintana Roo)"
                aria-label="Zona"
                className={`${sel} min-w-[11rem] flex-1`}
              />
              <span className="text-[13px] text-ink">va con</span>
              <select
                value={z.userId}
                onChange={(e) => setZonas((zs) => zs.map((x, j) => (j === i ? { ...x, userId: e.target.value } : x)))}
                aria-label="Asesor de la zona"
                className={sel}
              >
                <option value="">Elige asesor</option>
                {equipo.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setZonas((zs) => zs.filter((_, j) => j !== i))}
                aria-label="Quitar regla"
                className="grid size-10 place-items-center rounded-lg border-2 border-navy/25 text-navy hover:border-[#be123c] hover:text-[#be123c]"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setZonas((zs) => [...zs, { texto: "", userId: "" }])}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3 text-[13px] font-semibold text-navy hover:border-navy/50"
          >
            <Plus className="size-4" /> Agregar regla
          </button>
          <p className="text-[12.5px] text-ink">Puedes poner varias palabras separadas por coma. No distingue mayúsculas ni acentos.</p>
        </div>
      </section>

      <section className={card}>
        <div className={head}>
          <h2 className={h2}>3. Tarea automática de primer contacto</h2>
          <p className={sub}>Cada lead nuevo llega con una tarea de llamada ya programada, para que aparezca en “Mis tareas” sin crearla a mano.</p>
        </div>
        <div className="space-y-3 p-5">
          <label className="flex cursor-pointer items-center gap-3">
            <input type="checkbox" checked={tareaActiva} onChange={(e) => setTareaActiva(e.target.checked)} className="size-4 accent-[#011F5B]" />
            <span className="text-[14.5px] font-semibold text-navy">Crear la tarea “Primer contacto” al llegar un lead</span>
          </label>
          <div className={`flex flex-wrap items-center gap-2 text-[14px] text-navy ${tareaActiva ? "" : "opacity-50"}`}>
            <span>Plazo para contactarlo:</span>
            <select value={horas} disabled={!tareaActiva} onChange={(e) => setHoras(Number(e.target.value))} className={sel} aria-label="Plazo en horas">
              {[1, 2, 4, 8, 12, 24, 48, 72].map((h) => (
                <option key={h} value={h}>{h === 1 ? "1 hora" : `${h} horas`}</option>
              ))}
            </select>
          </div>
          <p className="text-[12.5px] text-ink">Pasado el plazo sin marcarla como hecha, la tarea aparece en rojo como vencida.</p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 xl:col-span-2">
        <button type="button" onClick={guardar} disabled={pending} className="btn-primary h-11 px-6 disabled:opacity-60">
          {pending ? "Guardando..." : "Guardar cambios"}
        </button>
        {msg && (
          <p role="status" className={`text-[13.5px] font-semibold ${msg.ok ? "text-emerald-700" : "text-[#be123c]"}`}>{msg.text}</p>
        )}
      </div>
    </div>
  );
}
