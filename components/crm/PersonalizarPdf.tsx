"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Eye, ImagePlus, Loader2, Plus, Printer, Trash2, X } from "lucide-react";
import { guardarPdfPredeterminado } from "@/app/admin/(panel)/cotizador/actions";
import { uploadContentImage } from "@/lib/content-actions";
import { reducirFoto } from "@/lib/reducir-foto";
import { FOTOS_PDF, LIMITES_PDF as L, PDF_ORIGINAL, type Encuadre, type PdfConfig } from "@/lib/cotizacion-pdf";
import { CampoNumero } from "./CampoNumero";
import { HojaCotizacion, RECUADRO_FOTO, type DatosCotizacion } from "./HojaCotizacion";
import { Interruptor, useAvisoSalir } from "./Interruptor";

const etiqueta = "mb-1.5 block text-[13px] font-semibold text-navy";
const pill = (on: boolean) =>
  `min-h-11 cursor-pointer rounded-lg border-2 px-3.5 text-[14px] font-semibold ${on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"}`;
const secundario =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3.5 text-[14px] font-semibold text-navy hover:border-navy/50 disabled:opacity-60";

export const igual = (a: PdfConfig, b: PdfConfig) => JSON.stringify(a) === JSON.stringify(b);

function Seccion({ titulo, on, onChange, abierta, onAbrir, apagada, editable, children }: { titulo: string; on: boolean; onChange: (v: boolean) => void; abierta: boolean; onAbrir: () => void; /** Qué pasa en la hoja sin esta sección. */ apagada: string; /** Tiene campos que siguen saliendo aunque se apague. */ editable?: boolean; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border-2 border-line bg-white">
      <div className="flex items-center gap-3 bg-[#dde4f0] py-2 pl-4 pr-3">
        <h3 className="min-w-0 flex-1 text-[14.5px] font-semibold leading-tight text-navy">
          {titulo}
          <span className={`mt-0.5 block text-[13px] sm:hidden ${on ? "text-[#15803d]" : "text-ink"}`}>{on ? "Activa" : "Inactiva"}</span>
        </h3>
        {(on || editable) && (
          <button type="button" onClick={onAbrir} aria-expanded={abierta} aria-label={`Editar ${titulo}`} className={`${secundario} shrink-0`}>
            Editar <ChevronDown className={`size-4 transition-transform ${abierta ? "rotate-180" : ""}`} />
          </button>
        )}
        <Interruptor on={on} onChange={onChange} label={`Incluir ${titulo}`} compacto textoAntes />
      </div>
      {!on && <p className="border-t-2 border-line px-4 py-3 text-[13.5px] leading-snug text-ink">{apagada}</p>}
      {(on || editable) && abierta && <div className="space-y-4 border-t-2 border-line p-4">{children}</div>}
    </section>
  );
}

/** Hoja carta a escala: 816 x 1056 px son 8.5 x 11 pulgadas. */
function VistaPrevia({ d, cfg }: { d: DatosCotizacion; cfg: PdfConfig }) {
  const marco = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  useEffect(() => {
    const medir = () => {
      if (marco.current) setEscala(marco.current.clientWidth / 816);
    };
    const ro = new ResizeObserver(medir);
    if (marco.current) ro.observe(marco.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={marco} role="img" aria-label="Vista previa de la hoja PDF" className="relative aspect-[816/1056] w-full overflow-hidden rounded-lg border-2 border-line bg-white">
      <div
        aria-hidden
        className="absolute left-0 top-0 w-[816px] origin-top-left text-navy"
        style={{ padding: "11mm 12mm", transform: `scale(${escala})`, visibility: escala ? "visible" : "hidden" }}
      >
        <HojaCotizacion d={d} cfg={cfg} />
      </div>
    </div>
  );
}

/** Copia invisible a tamaño real: avisa si no cabe en una hoja aunque la vista previa esté cerrada. */
function Medidor({ d, cfg, onExcede }: { d: DatosCotizacion; cfg: PdfConfig; onExcede: (v: boolean) => void }) {
  const hoja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = hoja.current;
    if (!el) return;
    const ro = new ResizeObserver(() => onExcede(el.offsetHeight > 1056));
    ro.observe(el);
    return () => ro.disconnect();
  }, [onExcede]);
  return (
    <div aria-hidden className="invisible relative h-0 overflow-hidden">
      <div ref={hoja} className="absolute left-0 top-0 w-[816px]" style={{ padding: "11mm 12mm" }}>
        <HojaCotizacion d={d} cfg={cfg} />
      </div>
    </div>
  );
}

export function PersonalizarPdf({ cfg, setCfg, base, setBase, excede, setExcede, esAdmin, datos }: { cfg: PdfConfig; setCfg: (f: (c: PdfConfig) => PdfConfig) => void; /** Diseño predeterminado del equipo. */ base: PdfConfig; setBase: (c: PdfConfig) => void; excede: boolean; setExcede: (v: boolean) => void; esAdmin: boolean; datos: DatosCotizacion }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  // Foto propia: se queda en este equipo hasta que se guarda como predeterminada.
  const [propia, setPropia] = useState<{ url: string; file?: File } | null>(FOTOS_PDF.some((f) => f.url === base.foto.url) ? null : { url: base.foto.url });
  const [ocupado, setOcupado] = useState<"foto" | "guardar" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [ampliada, setAmpliada] = useState(false);
  // Una foto más ancha que el recuadro se recorta a los lados, no arriba y abajo.
  const [ancha, setAncha] = useState(false);
  // Ya impresa, no hace falta avisar que se pierden los cambios.
  const [impresa, setImpresa] = useState<PdfConfig | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const poner = <K extends keyof PdfConfig>(k: K, p: Partial<PdfConfig[K]>) => {
    setMsg(null);
    setCfg((c) => ({ ...c, [k]: { ...c[k], ...p } }));
  };
  const punto = (i: number, p: Partial<PdfConfig["ventajas"]["puntos"][number]>) =>
    poner("ventajas", { puntos: cfg.ventajas.puntos.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const seccion = (k: keyof PdfConfig) => ({
    on: cfg[k].activa,
    onChange: (v: boolean) => {
      poner(k, { activa: v });
      if (v) setAbierta(k);
    },
    abierta: abierta === k,
    onAbrir: () => setAbierta((a) => (a === k ? null : k)),
  });

  async function elegirFoto(file: File | undefined) {
    if (!file) return;
    setOcupado("foto");
    setMsg(null);
    try {
      const chica = await reducirFoto(file);
      const url = URL.createObjectURL(chica);
      setPropia({ url, file: chica });
      poner("foto", { url });
    } catch {
      setMsg({ ok: false, text: "No se pudo abrir esa foto. Usa un archivo JPG o PNG." });
    }
    setOcupado(null);
  }

  async function guardar() {
    if (!window.confirm("Este diseño se aplicará a todas las cotizaciones nuevas del equipo. ¿Deseas continuar?")) return;
    setOcupado("guardar");
    setMsg(null);
    try {
      let url = cfg.foto.url;
      if (propia?.file && url === propia.url) {
        const fd = new FormData();
        fd.set("file", propia.file);
        url = (await uploadContentImage(fd)).url;
        setPropia({ url });
      }
      const limpio = await guardarPdfPredeterminado({ ...cfg, foto: { ...cfg.foto, url } });
      setBase(limpio);
      setCfg(() => limpio);
      setMsg({ ok: true, text: "Diseño guardado como predeterminado para todo el equipo." });
    } catch {
      setMsg({ ok: false, text: "No se pudo guardar. Revisa tu conexión e intenta de nuevo." });
    }
    setOcupado(null);
  }

  const cambiado = !igual(cfg, base);
  useAvisoSalir(cambiado && impresa !== cfg, "Los cambios del PDF no se conservarán. ¿Deseas salir?");
  useEffect(() => {
    const listo = () => setImpresa(cfg);
    window.addEventListener("afterprint", listo);
    return () => window.removeEventListener("afterprint", listo);
  }, [cfg]);
  useEffect(() => {
    if (!ampliada) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAmpliada(false);
    window.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
    };
  }, [ampliada]);
  const noCabe = excede && <p role="alert" className="mt-3 text-[14px] font-semibold leading-snug text-[#be123c]">El contenido excede una hoja y se imprimirá en dos. Elimina una ventaja o reduce los textos.</p>;
  const fotos = [...FOTOS_PDF, ...(propia ? [{ url: propia.url, nombre: "Tu foto" }] : [])];

  return (
    <div className="mt-8">
      <h2 className="font-display text-[1.25rem] font-semibold text-navy">Personalizar el PDF</h2>
      <p className="mt-1 max-w-3xl text-[14.5px] leading-snug text-ink">
        Activa, desactiva o edita cada sección. Los cambios se conservan mientras permanezcas en esta pantalla. El lote, la mensualidad, la leyenda legal y el contacto se incluyen siempre.
      </p>
      <div className="mt-4 grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-3">
          <Seccion titulo="Foto y encabezado" editable apagada="La hoja no incluirá la foto. El nombre y la ubicación se conservan." {...seccion("foto")}>
            {cfg.foto.activa && (<>
            <div>
              <p className={etiqueta}>Foto</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {fotos.map((f) => {
                  const on = cfg.foto.url === f.url;
                  return (
                    <button key={f.url} type="button" aria-pressed={on} onClick={(e) => { const i = e.currentTarget.querySelector("img"); if (i?.naturalHeight) setAncha(i.naturalWidth / i.naturalHeight > RECUADRO_FOTO); poner("foto", { url: f.url }); }} className={`cursor-pointer overflow-hidden rounded-lg border-2 text-left ${on ? "border-navy" : "border-line hover:border-navy/50"}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={f.url} alt="" onLoad={(e) => on && setAncha(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight > RECUADRO_FOTO)} className="h-16 w-full object-cover" />
                      <span className={`block truncate px-2 py-1.5 text-[13px] font-semibold ${on ? "bg-navy text-white" : "text-navy"}`}>{f.nombre}</span>
                    </button>
                  );
                })}
                <button type="button" onClick={() => archivo.current?.click()} disabled={ocupado !== null} className="flex min-h-[6.2rem] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-navy/40 px-1 text-center text-[13px] font-semibold leading-tight text-navy hover:border-navy disabled:opacity-60">
                  {ocupado === "foto" ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
                  {propia ? "Subir otra" : "Subir foto"}
                </button>
              </div>
              <input
                ref={archivo}
                type="file"
                accept="image/*"
                aria-label="Subir foto para el PDF"
                className="hidden"
                onChange={(e) => {
                  void elegirFoto(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>
            <div>
              <p className={etiqueta}>Encuadre de la foto</p>
              <div className="flex gap-2">
                {(["arriba", "centro", "abajo"] as Encuadre[]).map((x) => (
                  <button key={x} type="button" aria-pressed={cfg.foto.encuadre === x} onClick={() => poner("foto", { encuadre: x })} className={`flex-1 ${pill(cfg.foto.encuadre === x)}`}>
                    {x === "centro" ? "Centro" : x === "arriba" ? (ancha ? "Izquierda" : "Arriba") : ancha ? "Derecha" : "Abajo"}
                  </button>
                ))}
              </div>
            </div>
            </>)}
            <label className="block">
              <span className={etiqueta}>Nombre del desarrollo</span>
              <input className="vt-input h-11" maxLength={L.titulo} placeholder={`Si se deja vacío: ${PDF_ORIGINAL.foto.titulo}`} value={cfg.foto.titulo} onChange={(e) => poner("foto", { titulo: e.target.value })} />
            </label>
            <label className="block">
              <span className={etiqueta}>Ubicación</span>
              <input className="vt-input h-11" maxLength={L.lugar} value={cfg.foto.lugar} onChange={(e) => poner("foto", { lugar: e.target.value })} />
            </label>
          </Seccion>

          <Seccion titulo="Ventajas" apagada="La hoja no incluirá la lista de ventajas." {...seccion("ventajas")}>
            <label className="block">
              <span className={etiqueta}>Título de la sección</span>
              <input className="vt-input h-11" maxLength={L.titulo} placeholder={`Si se deja vacío: ${PDF_ORIGINAL.ventajas.titulo}`} value={cfg.ventajas.titulo} onChange={(e) => poner("ventajas", { titulo: e.target.value })} />
            </label>
            {!cfg.ventajas.puntos.some((p) => p.titulo.trim() || p.texto.trim()) && <p className="text-[13.5px] text-ink">Si no se registran ventajas, la sección no se incluye en la hoja.</p>}
            <ul className="space-y-3">
              {cfg.ventajas.puntos.map((p, i) => (
                <li key={i} className="rounded-xl border-2 border-line p-3">
                  <div className="flex items-center gap-2">
                    <input aria-label={`Ventaja ${i + 1}`} placeholder="Ventaja. Ej.: Escrituras en orden" className="vt-input h-11 font-semibold" maxLength={L.puntoTitulo} value={p.titulo} onChange={(e) => punto(i, { titulo: e.target.value })} />
                    <button type="button" aria-label={`Eliminar ventaja ${i + 1}`} title="Eliminar" onClick={() => poner("ventajas", { puntos: cfg.ventajas.puntos.filter((_, j) => j !== i) })} className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-line text-[#be123c] hover:border-[#be123c]">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <input aria-label={`Explicación de la ventaja ${i + 1}`} placeholder="Explicación. Ej.: Cada lote se entrega con su escritura" className="vt-input mt-2 h-11" maxLength={L.puntoTexto} value={p.texto} onChange={(e) => punto(i, { texto: e.target.value })} />
                </li>
              ))}
            </ul>
            {cfg.ventajas.puntos.length < L.puntos ? (
              <button type="button" onClick={() => poner("ventajas", { puntos: [...cfg.ventajas.puntos, { titulo: "", texto: "" }] })} className={secundario}>
                <Plus className="size-4" /> Agregar ventaja
              </button>
            ) : (
              <p className="text-[13.5px] text-ink">Máximo {L.puntos} ventajas, para conservar el formato de una hoja.</p>
            )}
          </Seccion>

          <Seccion titulo="Plusvalía proyectada" apagada="La cotización no incluirá el valor estimado a futuro." {...seccion("plusvalia")}>
            <label className="flex items-center justify-between gap-4">
              <span className="text-[14px] font-semibold text-navy">Aumento de valor al año</span>
              <span className="relative w-28 shrink-0">
                <CampoNumero className="vt-input h-11 pr-9 font-semibold" min={0} max={L.pct} step={0.5} value={cfg.plusvalia.pct} onChange={(pct) => poner("plusvalia", { pct })} />
                <span aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[14px] font-semibold text-ink">%</span>
              </span>
            </label>
            <p className={`text-[13.5px] leading-snug ${cfg.plusvalia.pct > PDF_ORIGINAL.plusvalia.pct ? "font-semibold text-[#be123c]" : "text-ink"}`}>
              {cfg.plusvalia.pct > PDF_ORIGINAL.plusvalia.pct
                ? `Estás usando ${cfg.plusvalia.pct}%. El sitio público muestra 4%: conviene contar con el sustento de este dato.`
                : cfg.plusvalia.pct > 0
                  ? "El sitio usa 4%, una estimación conservadora. La hoja siempre aclara que no es una garantía."
                  : "Con 0% la sección no se incluye en la hoja."}
            </p>
            <label className="block">
              <span className={etiqueta}>Explicación</span>
              <textarea rows={3} className="vt-textarea" maxLength={L.texto} value={cfg.plusvalia.texto} onChange={(e) => poner("plusvalia", { texto: e.target.value })} />
            </label>
          </Seccion>

          <div className="rounded-2xl border-2 border-line bg-white p-4">
            <p className="text-[14.5px] font-semibold text-navy">{cambiado ? "El PDF tiene cambios propios" : "Diseño predeterminado en uso"}</p>
            <p className="mt-1 text-[13.5px] leading-snug text-ink">
              {!cambiado
                ? "Es el diseño que todo el equipo ve al abrir el cotizador. Los cambios de esta sección no lo modifican."
                : esAdmin
                  ? "Los cambios ya están aplicados a esta cotización y no se conservan al salir."
                  : "Los cambios no se conservan al salir. El cotizador abrirá con el diseño predeterminado del equipo."}
            </p>
            {(cambiado || (esAdmin && !igual(cfg, PDF_ORIGINAL))) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {esAdmin && cambiado && (
                  <button type="button" onClick={guardar} disabled={ocupado !== null || excede} className={secundario}>
                    {ocupado === "guardar" && <Loader2 className="size-4 animate-spin" />}
                    {ocupado === "guardar" ? "Guardando" : "Usar para todo el equipo"}
                  </button>
                )}
                {cambiado && (
                  <button type="button" onClick={() => { setMsg(null); setCfg(() => base); }} disabled={ocupado !== null} className={secundario}>
                    Volver al predeterminado
                  </button>
                )}
                {esAdmin && !cambiado && (
                  <button type="button" onClick={() => { setMsg(null); setCfg(() => PDF_ORIGINAL); }} disabled={ocupado !== null} className={secundario}>
                    Volver al diseño original
                  </button>
                )}
              </div>
            )}
            {noCabe}
            <p role="status" className={`text-[14px] font-semibold ${msg ? "mt-2.5" : ""} ${msg?.ok ? "text-[#15803d]" : "text-[#be123c]"}`}>{msg?.text}</p>
          </div>
        </div>

        {/* Celular: la hoja se abre en grande desde cualquier punto mientras se edita. */}
        <button type="button" onClick={() => setAmpliada(true)} className="btn-primary sticky bottom-3 z-10 w-full shadow-lg lg:hidden">
          <Eye className="size-4" /> Ver vista previa
        </button>

        <div className="hidden rounded-2xl border-2 border-navy bg-white p-4 lg:sticky lg:top-4 lg:block">
          <p className="mb-3 text-[14.5px] font-semibold text-navy">Vista previa de la hoja</p>
          <VistaPrevia d={datos} cfg={cfg} />
          {noCabe}
          <button type="button" onClick={() => window.print()} className="btn-primary mt-3 w-full">
            <Printer className="size-4" /> Imprimir o guardar PDF
          </button>
        </div>
      </div>

      <Medidor d={datos} cfg={cfg} onExcede={setExcede} />

      {ampliada && (
        <div role="dialog" aria-modal="true" aria-label="Hoja de cotización" onClick={() => setAmpliada(false)} className="fixed inset-0 z-[60] flex flex-col bg-navy/80 print:hidden">
          <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-2 bg-white px-4 py-2.5">
            <button type="button" onClick={() => window.print()} className="btn-primary min-h-11 flex-1 whitespace-nowrap px-3">
              <Printer className="size-4" /> Imprimir o guardar PDF
            </button>
            <button type="button" autoFocus aria-label="Cerrar" onClick={() => setAmpliada(false)} className={`${secundario} w-11 shrink-0 px-0`}>
              <X className="size-5" />
            </button>
          </div>
          {excede && <p role="alert" className="bg-white px-4 pb-2.5 text-[14px] font-semibold leading-snug text-[#be123c]">El contenido excede una hoja y se imprimirá en dos.</p>}
          <div className="flex-1 overflow-auto p-3">
            <div className="mx-auto w-[640px]" onClick={(e) => e.stopPropagation()}>
              <VistaPrevia d={datos} cfg={cfg} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
