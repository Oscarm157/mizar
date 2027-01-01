"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { agregarTipo, eliminarTipo, renombrarTipo, type ResultadoTipo } from "@/app/admin/(panel)/propiedades/tipos/actions";
import { CLASES_TIPO, claseTipo, TIPOS, type ClaseTipo, type TipoPropio } from "@/components/propiedades/data";

const tarjeta = "overflow-hidden rounded-2xl border-2 border-line bg-white";
const secundario =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3.5 text-[14px] font-semibold text-navy hover:border-navy/50 disabled:cursor-not-allowed disabled:opacity-50";
const cuantas = (n: number) => (n ? `${n} ${n === 1 ? "propiedad" : "propiedades"}` : "Sin propiedades");

export function TiposPropiedad({ inicial, usos }: { inicial: TipoPropio[]; usos: Record<string, number> }) {
  const [tipos, setTipos] = useState(inicial);
  const [nombre, setNombre] = useState("");
  const [clase, setClase] = useState<ClaseTipo | "">("");
  const [editando, setEditando] = useState<{ value: string; label: string } | null>(null);
  const [abierto, setAbierto] = useState(true);
  const incluidos = [...TIPOS].sort((a, b) => Number(a.value === "otro") - Number(b.value === "otro") || (usos[b.value] ?? 0) - (usos[a.value] ?? 0));
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; en: "alta" | "lista" } | null>(null);

  async function correr(en: "alta" | "lista", f: () => Promise<ResultadoTipo>) {
    setOcupado(true);
    setMsg(null);
    let ok = false;
    try {
      const r = await f();
      ok = r.ok;
      setTipos(r.tipos);
      setMsg({ ok, text: r.text, en });
    } catch {
      setMsg({ ok: false, text: "No se pudo guardar. Revisa tu conexión e intenta de nuevo.", en });
    }
    setOcupado(false);
    return ok;
  }
  const aviso = (en: "alta" | "lista") => (
    <p role="status" className={`text-[14px] font-semibold ${msg?.en === en ? "mt-3" : ""} ${msg?.ok ? "text-[#15803d]" : "text-[#be123c]"}`}>
      {msg?.en === en ? msg.text : ""}
    </p>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
      <form
        className={`${tarjeta} max-lg:order-3`}
        onSubmit={async (e) => {
          e.preventDefault();
          if (await correr("alta", () => agregarTipo(nombre, clase as ClaseTipo))) {
            setNombre("");
            setClase("");
          }
        }}
      >
        <h2 className="border-b-2 border-line bg-[#DDE4F0] px-5 py-3 text-[16px] font-semibold text-navy">Agregar tipo de propiedad</h2>
        <div className="p-5">
        <label className="block">
          <span className="mb-1.5 block text-[14px] font-semibold text-navy">1. Nombre del tipo</span>
          <input className="vt-input h-11" maxLength={30} placeholder="Ej.: Bodega, Oficina, Villa o Rancho" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <span className="mt-1.5 block text-[14px] text-ink">En singular. Por ejemplo, Bodega en lugar de Bodegas.</span>
        </label>
        <fieldset className="mt-5">
          <legend className="mb-1.5 text-[14px] font-semibold text-navy">2. Categoría</legend>
          <p className="mb-2 text-[14px] text-ink">Define qué datos se solicitan al registrar la propiedad.</p>
          <div className="grid gap-2">
            {CLASES_TIPO.map((c) => (
              <label key={c.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3.5 py-2.5 ${clase === c.value ? "border-navy bg-[#eef2f9]" : "border-line hover:border-navy/50"}`}>
                <input type="radio" name="clase" value={c.value} checked={clase === c.value} onChange={() => setClase(c.value)} className="mt-1 size-4 shrink-0 accent-[#011F5B]" />
                <span className="text-[14px] leading-snug text-ink">
                  <span className="block text-[15px] font-semibold text-navy">{c.label}</span>
                  <span className="block">{c.como}. Ejemplos: {c.ejemplo}.</span>
                  <span className="mt-1 block"><span className="font-semibold text-navy">Datos que se solicitan:</span> {c.datos.slice(0, -1).join(", ")} y {c.datos.at(-1)}.</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-3 text-[14px] text-ink">El nombre se puede cambiar después. Para cambiar la categoría, elimina el tipo y agrégalo de nuevo.</p>
        <button type="submit" disabled={ocupado || !nombre.trim() || !clase} className="btn-primary mt-4 min-h-11 px-4 disabled:opacity-60">
          {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Agregar tipo
        </button>
        {aviso("alta")}
        </div>
      </form>

      <div className="contents lg:block lg:space-y-5">
        <details open={abierto} onToggle={(e) => setAbierto(e.currentTarget.open)} className={`${tarjeta} group max-lg:order-1`}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 bg-[#DDE4F0] px-5 py-3 text-[16px] font-semibold text-navy [&::-webkit-details-marker]:hidden">
            Tipos incluidos en el sistema ({TIPOS.length})
            <ChevronDown className="size-5 shrink-0 group-open:rotate-180" />
          </summary>
          <div className="grid gap-x-8 gap-y-4 border-t-2 border-line px-5 py-4 sm:grid-cols-2">
            {CLASES_TIPO.map((c) => (
              <div key={c.value}>
                <h3 className="border-b-2 border-line pb-1 text-[14px] text-ink">{c.label}</h3>
                <ul>
                  {incluidos.filter((t) => claseTipo(t.value) === c.value).map((t) => (
                    <li key={t.value} className="flex items-baseline justify-between gap-3 pt-2 text-[14.5px]">
                      <span className="font-semibold text-navy">{t.label}</span>
                      <span className="shrink-0 text-[14px] text-ink">{usos[t.value] ? cuantas(usos[t.value]) : "Sin usar"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>

        <section className={`${tarjeta} max-lg:order-2`}>
          <h2 className="border-b-2 border-line bg-[#DDE4F0] px-5 py-3 text-[16px] font-semibold text-navy">Tipos agregados por el equipo</h2>
          <div className="px-5 pb-4">
          {tipos.length === 0 ? (
            <p className="pt-4 text-[14.5px] text-ink">Aún no se han agregado tipos.</p>
          ) : (
            <ul className="divide-y-2 divide-line">
              {tipos.map((t) => {
                const n = usos[t.value] ?? 0;
                return (
                  <li key={t.value} className="py-3">
                    {editando?.value === t.value ? (
                      <form
                        className="flex flex-wrap gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (await correr("lista", () => renombrarTipo(t.value, editando.label))) setEditando(null);
                        }}
                      >
                        <input autoFocus aria-label={`Nuevo nombre de ${t.label}`} className="vt-input h-11 min-w-40 flex-1" maxLength={30} value={editando.label} onChange={(e) => setEditando({ ...editando, label: e.target.value })} />
                        <button type="submit" disabled={ocupado || !editando.label.trim()} className="btn-primary min-h-11 px-4 disabled:opacity-60">Guardar</button>
                        <button type="button" onClick={() => setEditando(null)} className={secundario}>Cancelar</button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-40 flex-1">
                          <p className="text-[15px] font-semibold text-navy">{t.label}</p>
                          <p className="text-[14px] text-ink">{CLASES_TIPO.find((c) => c.value === claseTipo(t.value))?.label} · {cuantas(n)}{n ? `. Para eliminarlo, cámbiala${n > 1 ? "s" : ""} a otro tipo.` : ""}</p>
                        </div>
                        <button type="button" disabled={ocupado} aria-label={`Cambiar nombre de ${t.label}`} onClick={() => setEditando({ ...t })} className={secundario}>
                          <Pencil className="size-4" /> Renombrar
                        </button>
                        {n === 0 && (
                          <button
                            type="button"
                            disabled={ocupado}
                            aria-label={`Eliminar ${t.label}`}
                            onClick={() => window.confirm(`¿Eliminar el tipo ${t.label}?`) && void correr("lista", () => eliminarTipo(t.value))}
                            className={`${secundario} text-[#be123c]!`}
                          >
                            <Trash2 className="size-4" /> Eliminar
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {aviso("lista")}
          </div>
        </section>
      </div>
    </div>
  );
}
