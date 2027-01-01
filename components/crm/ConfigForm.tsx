"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { guardarConfig } from "@/app/admin/(panel)/configuracion/actions";
import { MODOS, type CrmConfig } from "@/lib/crm-config-shared";
import { BarraGuardar, Interruptor } from "./Interruptor";

type Persona = { id: string; name: string; rol: string };

const sel =
  "h-11 rounded-lg border-2 border-navy/25 bg-white px-3 text-[15px] text-navy outline-none focus:border-navy";
const btn =
  "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3 text-[13.5px] font-semibold text-navy hover:border-navy/50";

/** Una regla en lenguaje llano: cuándo se cumple, qué hace el CRM y si está encendida. */
function Regla({
  id,
  cuando,
  hace,
  on,
  onChange,
  abierta,
  onAbrir,
  extra,
  children,
}: {
  id: string;
  cuando: ReactNode;
  hace: ReactNode;
  on: boolean;
  onChange: (v: boolean) => void;
  abierta?: boolean;
  onAbrir?: () => void;
  extra?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="px-5 py-4">
      <div className="grid gap-x-5 gap-y-2 lg:grid-cols-[12rem_minmax(0,1fr)_23.5rem] lg:items-center">
        <p className="text-[14px] text-ink">{cuando}</p>
        <p className={`text-[15.5px] font-semibold leading-snug ${on ? "text-navy" : "text-ink"}`}>{hace}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Interruptor on={on} onChange={onChange} label={`Regla: ${id}`} />
          {onAbrir && (
            <button type="button" onClick={onAbrir} aria-expanded={abierta} className={btn}>
              Cambiar <ChevronDown className={`size-4 transition-transform ${abierta ? "rotate-180" : ""}`} />
            </button>
          )}
          {extra}
        </div>
      </div>
      {abierta && <div className="mt-4 rounded-xl border-2 border-navy/20 bg-surface p-4">{children}</div>}
    </li>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border-2 border-navy/25 bg-white">
      <h2 className="border-b-2 border-navy/25 bg-[#dde4f0] px-5 py-3 font-display text-[16px] font-semibold text-navy">{titulo}</h2>
      <ul className="divide-y-2 divide-navy/15">{children}</ul>
    </section>
  );
}

/** Aviso por correo: aquí solo se ve su estado; se cambia en Correos, su única pantalla. */
function AvisoCorreo({ id, cuando, hace, on }: { id: string; cuando: string; hace: string; on: boolean }) {
  return (
    <li className="grid gap-x-5 gap-y-2 px-5 py-4 lg:grid-cols-[12rem_minmax(0,1fr)_23.5rem] lg:items-center">
      <p className="text-[14px] text-ink">{cuando}</p>
      <p className={`text-[15.5px] font-semibold leading-snug ${on ? "text-navy" : "text-ink"}`}>{hace}</p>
      <div className="flex flex-wrap items-center gap-3">
        <span className={`w-[4.2rem] text-[14px] font-semibold ${on ? "text-[#15803d]" : "text-ink"}`}>{on ? "Activo" : "Inactivo"}</span>
        <Link href={`/admin/configuracion/correos?ver=${id}`} className={btn}>Cambiar en Correos</Link>
      </div>
    </li>
  );
}

type Datos = Omit<CrmConfig, "menu" | "avisoLead" | "avisoVencidas">;

export function ConfigForm({ inicial, equipo }: { inicial: CrmConfig; equipo: Persona[] }) {
  const de = (c: CrmConfig): Datos => ({ asignacion: c.asignacion, zonas: c.zonas, tareaAuto: c.tareaAuto});
  const [guardado, setGuardado] = useState<Datos>(() => de(inicial));
  const [d, setD] = useState<Datos>(guardado);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const cambios = JSON.stringify(d) !== JSON.stringify(guardado);
  const poner = (p: Partial<Datos>) => {
    setMsg(null);
    setD((x) => ({ ...x, ...p }));
  };
  const asig = (p: Partial<Datos["asignacion"]>) => poner({ asignacion: { ...d.asignacion, ...p } });
  const zona = (i: number, p: Partial<Datos["zonas"][number]>) => poner({ zonas: d.zonas.map((z, j) => (j === i ? { ...z, ...p } : z)) });
  const abrir = (k: string) => setAbierta((a) => (a === k ? null : k));

  const { modo, personaId, participantes } = d.asignacion;
  const reparto = modo === "turnos" || modo === "equilibrado" || modo === "aleatorio";
  const nombre = (id: string | null) => equipo.find((u) => u.id === id)?.name;
  const nombres = participantes.map(nombre).filter(Boolean).join(", ");
  const horas = d.tareaAuto.horas;

  const textoReparto =
    modo === "manual"
      ? "Se reparte automáticamente entre los asesores"
      : modo === "persona"
        ? `Se asigna a ${nombre(personaId) ?? "…"}`
        : `${modo === "turnos" ? "Se asigna por turnos" : modo === "equilibrado" ? "Se asigna al asesor con menos leads abiertos" : "Se asigna al azar"}${nombres ? ` entre: ${nombres}` : ""}`;

  const vigentes = participantes.filter((id) => nombre(id));
  const falta =
    modo === "persona" && !nombre(personaId) ? "Persona pendiente de asignar" : reparto && !vigentes.length ? "Participantes pendientes de asignar" : null;

  const guardar = () =>
    start(async () => {
      setMsg(null);
      const incompleta = d.zonas.some((z) => !z.texto.trim() || !z.userId);
      if (incompleta) return setMsg({ ok: false, text: "Completa la zona y el asesor de cada regla, o elimínala." });
      const res = await guardarConfig(d).catch(() => ({ error: "No se pudo guardar. Revisa tu conexión e inténtalo de nuevo." }));
      if (res.error) return setMsg({ ok: false, text: res.error });
      setGuardado(d);
      setMsg({ ok: true, text: "Cambios guardados. Aplican desde el siguiente lead." });
    });

  return (
    <>
      <div className="space-y-5">
        <Grupo titulo="Asignación de leads">
          <Regla
            id="reparto de leads"
            cuando="Al recibir un lead"
            hace={falta ? <span className="text-[#be123c]">{falta}</span> : textoReparto}
            on={modo !== "manual"}
            onChange={(v) => {
              if (v) {
                // Recupera el último modo; si nadie participa aún, propone a los asesores de ventas.
                const asesores = equipo.filter((u) => u.rol === "Asesor de ventas").map((u) => u.id);
                asig({ modo: d.asignacion.previo ?? "turnos", participantes: participantes.length ? participantes : asesores });
              } else asig({ modo: "manual", previo: modo });
              setAbierta(v ? "reparto" : null);
            }}
            abierta={abierta === "reparto"}
            onAbrir={() => abrir("reparto")}
          >
            <div className="space-y-2">
              {MODOS.filter((m) => m.value !== "manual").map((m) => (
                <label key={m.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-white px-4 py-3 ${modo === m.value ? "border-navy" : "border-navy/15"}`}>
                  <input type="radio" name="modo" checked={modo === m.value} onChange={() => asig({ modo: m.value, previo: m.value })} className="mt-1 size-4 accent-[#011F5B]" />
                  <span>
                    <span className="block text-[14.5px] font-semibold text-navy">{m.label}</span>
                    <span className="block text-[13.5px] text-ink">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {modo === "persona" && (
              <label className="mt-4 block text-[14px] font-semibold text-navy">
                Persona que recibe los leads
                <select value={personaId ?? ""} onChange={(e) => asig({ personaId: e.target.value || null })} className={`${sel} mt-1.5 block w-full font-normal sm:w-80`}>
                  <option value="">Elige a la persona</option>
                  {equipo.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.rol})</option>
                  ))}
                </select>
              </label>
            )}
            {reparto && (
              <div className="mt-4">
                <p className="mb-2 text-[14px] font-semibold text-navy">¿Quiénes participan?</p>
                <div className="flex flex-wrap gap-2">
                  {equipo.map((u) => {
                    const c = participantes.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 px-3 text-[14px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${
                          c ? "border-navy bg-navy text-white" : "border-navy/25 bg-white text-navy"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={c}
                          onChange={() => asig({ participantes: c ? participantes.filter((x) => x !== u.id) : [...participantes, u.id] })}
                          className="sr-only"
                        />
                        {c && <Check className="size-3.5" strokeWidth={3} />}
                        <span className="font-semibold">{u.name}</span>
                        <span className={c ? "text-white/85" : "text-ink"}>{u.rol}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-2 text-[13.5px] text-ink">Las personas no seleccionadas no reciben leads automáticamente.</p>
              </div>
            )}
          </Regla>

          {d.zonas.map((z, i) => (
            <Regla
              key={i}
              id={`zona ${z.texto || i + 1}`}
              cuando={z.texto.trim() ? <>Cuando el lead busca en <strong className="font-semibold text-navy">{z.texto}</strong></> : "Cuando el lead busca en una zona"}
              hace={nombre(z.userId) ? `Se asigna a ${nombre(z.userId)}` : <span className="text-[#be123c]">Asesor pendiente de asignar</span>}
              on={z.activa}
              onChange={(v) => zona(i, { activa: v })}
              abierta={abierta === `zona${i}`}
              onAbrir={() => abrir(`zona${i}`)}
              extra={
                <button
                  type="button"
                  onClick={() => {
                    poner({ zonas: d.zonas.filter((_, j) => j !== i) });
                    setAbierta(null);
                  }}
                  className={`${btn} hover:border-[#be123c] hover:text-[#be123c]`}
                >
                  <Trash2 className="size-4" /> Eliminar
                </button>
              }
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-[14px] font-semibold text-navy">
                  Zona
                  <input value={z.texto} onChange={(e) => zona(i, { texto: e.target.value })} placeholder="Ej.: Cancún, Quintana Roo" className={`${sel} mt-1.5 w-full font-normal`} />
                </label>
                <label className="block text-[14px] font-semibold text-navy">
                  Asesor
                  <select value={z.userId} onChange={(e) => zona(i, { userId: e.target.value })} className={`${sel} mt-1.5 w-full font-normal`}>
                    <option value="">Elige al asesor</option>
                    {equipo.map((u) => (
                      <option key={u.id} value={u.id}>{u.name}</option>
                    ))}
                  </select>
                </label>
              </div>
              <p className="mt-2.5 text-[13.5px] text-ink">Puedes escribir varias zonas separadas por coma. Se revisa la ubicación del lead y la propiedad que consultó.</p>
            </Regla>
          ))}

          <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
            <button
              type="button"
              onClick={() => {
                poner({ zonas: [...d.zonas, { texto: "", userId: "", activa: true }] });
                setAbierta(`zona${d.zonas.length}`);
              }}
              className={btn}
            >
              <Plus className="size-4" /> Agregar regla por zona
            </button>
            <p className="min-w-0 flex-1 basis-60 text-[13.5px] text-ink">Asigna los leads de una plaza siempre al mismo asesor. Tiene prioridad sobre el reparto general.</p>
          </li>
        </Grupo>

        <Grupo titulo="Seguimiento y avisos">
          <Regla
            id="tarea de primer contacto"
            cuando="Al recibir un lead"
            hace={`Se crea la tarea “Primer contacto” con ${horas === 1 ? "1 hora" : `${horas} horas`} de plazo`}
            on={d.tareaAuto.activa}
            onChange={(v) => poner({ tareaAuto: { ...d.tareaAuto, activa: v } })}
            abierta={abierta === "tarea"}
            onAbrir={() => abrir("tarea")}
          >
            <label className="block text-[14px] font-semibold text-navy">
              Plazo para contactar al lead
              <select value={horas} onChange={(e) => poner({ tareaAuto: { ...d.tareaAuto, horas: Number(e.target.value) } })} className={`${sel} mt-1.5 block w-full font-normal sm:w-48`}>
                {[1, 2, 4, 8, 12, 24, 48, 72].map((h) => (
                  <option key={h} value={h}>{h === 1 ? "1 hora" : `${h} horas`}</option>
                ))}
              </select>
            </label>
            <p className="mt-2.5 text-[13.5px] text-ink">Si el plazo vence sin que la tarea se marque como hecha, se muestra en rojo en “Mis tareas”. Desactivar la regla no elimina las tareas existentes.</p>
          </Regla>
          <AvisoCorreo id="lead" cuando="Al recibir un lead" hace="Se envía un correo a ventas y al asesor asignado" on={inicial.avisoLead} />
          <AvisoCorreo id="vencidas" cuando="Cada mañana" hace="Se envía un correo a cada persona con sus tareas vencidas" on={inicial.avisoVencidas} />
        </Grupo>
      </div>

      <BarraGuardar
        cambios={cambios}
        pending={pending}
        falta={falta ? `Reparto de leads: ${falta.charAt(0).toLowerCase()}${falta.slice(1)}.` : null}
        msg={msg}
        guardar={guardar}
        descartar={() => {
          setD(guardado);
          setMsg(null);
          setAbierta(null);
        }}
      />
    </>
  );
}
