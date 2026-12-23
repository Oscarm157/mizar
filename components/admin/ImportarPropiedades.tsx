"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Download, FileSpreadsheet, FolderOpen, ImagePlus, Loader2, X } from "lucide-react";
import { categoriaInfo, formatBanos, formatM2, priceLabel, tipoLabel, type Property } from "@/components/propiedades/data";
import { finishImportAction, importPropertyAction } from "@/app/admin/propiedades/actions";
import { norm, repartirFotos, type FilaImportada, type ResultadoLectura } from "@/lib/importar-propiedades";
import { stateName } from "@/lib/mexicoStates";
import { reducirFoto } from "@/lib/reducir-foto";
import { buildProperty } from "./propertyDraft";
import PropTabs from "./PropTabs";

type Archivo = { ruta: string; file: File };
/** `mini` es la miniatura; crearla también confirma que el navegador puede abrir la foto. */
type Foto = Archivo & { id: string; mini: string };
type Avance = { estado: "guardando" | "guardada" | "fallo"; texto?: string };

const ES_FOTO = /\.(jpe?g|png|webp|heic|heif|avif)$/i;
const BOTON = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-[0.92rem] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const PRIMARIO = `${BOTON} bg-navy text-white hover:bg-brand-dark`;
const SECUNDARIO = `${BOTON} border-2 border-line bg-white text-navy hover:bg-surface`;

const cuenta = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const llave = (f: FilaImportada) => norm(f.clave || f.draft.title);

/** Recorre lo que se arrastra, incluidas carpetas completas. */
async function leerArrastre(items: DataTransferItemList): Promise<Archivo[]> {
  const out: Archivo[] = [];
  const entrar = async (e: FileSystemEntry): Promise<void> => {
    if (e.isFile) {
      const file = await new Promise<File>((ok, no) => (e as FileSystemFileEntry).file(ok, no));
      out.push({ ruta: e.fullPath, file });
      return;
    }
    const lector = (e as FileSystemDirectoryEntry).createReader();
    // readEntries entrega por tandas; se pide hasta que regresa vacío.
    for (;;) {
      const tanda = await new Promise<FileSystemEntry[]>((ok, no) => lector.readEntries(ok, no));
      if (!tanda.length) break;
      for (const x of tanda) await entrar(x);
    }
  };
  const entradas = Array.from(items).map((i) => i.webkitGetAsEntry()).filter((e): e is FileSystemEntry => Boolean(e));
  for (const e of entradas) await entrar(e);
  return out;
}

async function miniatura(file: File): Promise<string | null> {
  try {
    const bmp = await createImageBitmap(file);
    const k = 160 / Math.min(bmp.width, bmp.height);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(bmp.width * k));
    cv.height = Math.max(1, Math.round(bmp.height * k));
    cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
    bmp.close();
    return cv.toDataURL("image/jpeg", 0.7);
  } catch {
    return null;
  }
}

/** Lo capturado, en una línea, para detectar un dato mal puesto. */
function resumen(p: Property): string {
  const banos = formatBanos(p.banos);
  return [
    p.terrenoM2 && `${formatM2(p.terrenoM2)} de terreno`,
    p.construccionM2 && `${formatM2(p.construccionM2)} de construcción`,
    p.recamaras && cuenta(p.recamaras, "recámara", "recámaras"),
    banos && `${banos} ${banos === "1" ? "baño" : "baños"}`,
    p.estacionamientos && cuenta(p.estacionamientos, "estacionamiento", "estacionamientos"),
    p.manzana && `manzana ${p.manzana}`,
    p.lote && `lote ${p.lote}`,
    p.descuentoPct && `${p.descuentoPct}% de descuento`,
    p.financiamiento && `financiamiento con ${p.enganchePct ?? 10}% de enganche a ${p.plazoMeses ?? 120} meses`,
    p.destacado && "TOP",
  ].filter(Boolean).join(" · ");
}

async function subirFoto(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", await reducirFoto(file));
  const res = await fetch("/api/admin/property-photo", { method: "POST", body: fd });
  if (!res.ok) throw new Error("upload");
  return ((await res.json()) as { url: string }).url;
}

type Grupo = "corregir" | "revisar" | "existe" | "lista";
const GRUPOS: { key: Grupo; label: string; cls: string; pill: string }[] = [
  { key: "corregir", label: "Por corregir", cls: "bg-red-700", pill: "Por corregir" },
  { key: "revisar", label: "Por revisar", cls: "bg-[#b4541f]", pill: "Revisar" },
  { key: "existe", label: "Ya existen", cls: "bg-slate-600", pill: "Ya existe" },
  { key: "lista", label: "Listas", cls: "bg-emerald-700", pill: "Lista" },
];
const grupoDe = (f: FilaImportada): Grupo => (f.errores.length ? "corregir" : f.existe ? "existe" : f.avisos.length ? "revisar" : "lista");

/** Recuadro que recibe lo que se arrastra encima. */
function Receptor({ clase, alSoltar, children }: { clase: (encima: boolean) => string; alSoltar: (d: DataTransfer) => void; children: React.ReactNode }) {
  const [encima, setEncima] = useState(false);
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => { e.preventDefault(); setEncima(false); alSoltar(e.dataTransfer); }}
      className={clase(encima)}
    >
      {children}
    </div>
  );
}

function Paso({ n, titulo, extra, children }: { n: number; titulo: string; extra?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col p-5">
      <h2 className="flex items-center gap-2.5 text-[1.02rem] font-bold text-navy">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-navy text-[0.85rem] text-white">{n}</span>
        {titulo}
        {extra && <span className="text-[0.85rem] font-medium text-ink">{extra}</span>}
      </h2>
      {children}
    </section>
  );
}

function Pill({ f, a }: { f: FilaImportada; a?: Avance }) {
  const g = GRUPOS.find((x) => x.key === grupoDe(f))!;
  const [cls, txt] =
    a?.estado === "guardada" ? ["bg-emerald-700", "Guardada"]
    : a?.estado === "guardando" ? ["bg-navy", "Guardando…"]
    : a?.estado === "fallo" ? ["bg-red-700", "No se guardó"]
    : [g.cls, g.pill];
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[0.8rem] font-semibold text-white ${cls}`}>{txt}</span>;
}

/** Alta masiva: plantilla, archivo lleno, fotos y revisión antes de guardar. */
export default function ImportarPropiedades() {
  const [archivo, setArchivo] = useState("");
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState("");
  const [res, setRes] = useState<ResultadoLectura | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [manual, setManual] = useState<Record<string, Foto[]>>({});
  const [quitadas, setQuitadas] = useState<Set<string>>(new Set());
  const [ilegibles, setIlegibles] = useState<string[]>([]);
  const [abriendo, setAbriendo] = useState(false);
  const [filtro, setFiltro] = useState<Grupo | "todas">("todas");
  const [abierta, setAbierta] = useState<number | null>(null);
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set());
  const [publicar, setPublicar] = useState(false);
  const [avance, setAvance] = useState<Record<number, Avance>>({});
  const [guardando, setGuardando] = useState(false);
  const excelRef = useRef<HTMLInputElement>(null);
  const carpetaRef = useRef<HTMLInputElement>(null);
  const fotosRef = useRef<HTMLInputElement>(null);
  const filaRef = useRef<HTMLInputElement>(null);
  const filaActual = useRef("");
  const revision = useRef<HTMLDivElement>(null);

  // React no conoce el atributo para elegir carpetas.
  useEffect(() => carpetaRef.current?.setAttribute("webkitdirectory", ""), []);

  useEffect(() => {
    if (!guardando) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [guardando]);

  const filas = useMemo(() => res?.filas ?? [], [res]);
  const reparto = useMemo(
    () => repartirFotos(fotos, filas.map((f) => ({ fila: f.fila, clave: f.clave, titulo: f.draft.title }))),
    [fotos, filas]
  );
  // Dos renglones sin clave y con el mismo título no deben compartir fotos.
  const repetidas = useMemo(() => {
    const n = new Map<string, number>();
    for (const f of filas) n.set(llave(f), (n.get(llave(f)) ?? 0) + 1);
    return n;
  }, [filas]);
  const idFotos = (f: FilaImportada) => ((repetidas.get(llave(f)) ?? 0) > 1 ? `${llave(f)}#${f.fila}` : llave(f));
  const fotosDe = (f: FilaImportada): Foto[] =>
    [...(reparto.porFila.get(f.fila) ?? []), ...(manual[idFotos(f)] ?? [])].filter((x) => !quitadas.has(x.id));

  async function abrirExcel(file?: File) {
    if (!file || guardando) return;
    setLeyendo(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await fetch("/api/admin/propiedades-importar", { method: "POST", body: fd });
      const j = (await r.json()) as ResultadoLectura & { error?: string };
      if (!r.ok || j.error) throw new Error(j.error);
      setRes(j);
      setArchivo(file.name);
      setAvance({});
      setFiltro("todas");
      setAbierta(null);
      setMarcadas(new Set(j.filas.filter((f) => !f.errores.length && !f.existe).map((f) => f.fila)));
      window.setTimeout(() => revision.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (e) {
      setRes(null);
      setArchivo("");
      setError((e instanceof Error && e.message) || "No se pudo leer el archivo. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setLeyendo(false);
      if (excelRef.current) excelRef.current.value = "";
    }
  }

  /** Abre cada foto al elegirla, para avisar en ese momento de las que no se pueden leer. */
  async function abrirFotos(nuevas: Archivo[]): Promise<Foto[]> {
    const lista = nuevas.filter((f) => ES_FOTO.test(f.file.name) || f.file.type.startsWith("image/"));
    if (!lista.length) return [];
    setAbriendo(true);
    setIlegibles([]);
    const buenas: Foto[] = [];
    const malas: string[] = [];
    for (let i = 0; i < lista.length; i += 4) {
      const tanda = lista.slice(i, i + 4);
      const minis = await Promise.all(tanda.map((f) => miniatura(f.file)));
      tanda.forEach((f, j) => {
        const mini = minis[j];
        if (mini) buenas.push({ ...f, mini, id: `${f.ruta}|${f.file.size}|${f.file.lastModified}` });
        else malas.push(f.file.name);
      });
    }
    setIlegibles(malas);
    setAbriendo(false);
    const ids = new Set(buenas.map((f) => f.id));
    setQuitadas((cur) => new Set([...cur].filter((x) => !ids.has(x))));
    return buenas;
  }
  const sinRepetir = (cur: Foto[], nuevas: Foto[]) => [...cur, ...nuevas.filter((f) => !cur.some((x) => x.id === f.id))];
  async function agregarFotos(nuevas: Archivo[]) {
    const buenas = await abrirFotos(nuevas);
    setFotos((cur) => sinRepetir(cur, buenas));
  }
  async function agregarAFila(k: string, nuevas: Archivo[]) {
    const buenas = await abrirFotos(nuevas);
    setManual((cur) => ({ ...cur, [k]: sinRepetir(cur[k] ?? [], buenas) }));
  }
  const deInput = (l: FileList | null): Archivo[] => Array.from(l ?? []).map((file) => ({ file, ruta: file.webkitRelativePath || file.name }));

  /** Una cesión con la dirección en el título no se publica: el cliente podría ir directo. */
  const seGuarda = (f: FilaImportada) =>
    marcadas.has(f.fila) && !f.errores.length && avance[f.fila]?.estado !== "guardada" && !(publicar && f.direccion);

  async function guardar() {
    const lote = filas.filter(seGuarda);
    if (!lote.length) return;
    setGuardando(true);
    const marcar = (fila: number, a: Avance) => setAvance((cur) => ({ ...cur, [fila]: a }));
    for (const f of lote) {
      const archivos = fotosDe(f);
      marcar(f.fila, { estado: "guardando", texto: archivos.length ? `Subiendo ${cuenta(archivos.length, "foto", "fotos")}` : undefined });
      try {
        const urls: (string | null)[] = [];
        for (let i = 0; i < archivos.length; i += 3) {
          urls.push(...(await Promise.all(archivos.slice(i, i + 3).map((x) => subirFoto(x.file).catch(() => null)))));
        }
        const bien = urls.filter((u): u is string => Boolean(u));
        const photos = bien.map((src, i) => ({ id: `${i}`, src, caption: "", isCover: i === 0 }));
        await importPropertyAction(buildProperty({ ...f.draft, status: publicar ? "published" : "draft", photos }));
        const mal = urls.length - bien.length;
        marcar(f.fila, { estado: "guardada", texto: mal ? `No se ${mal === 1 ? "subió 1 foto" : `subieron ${mal} fotos`}. Agrégalas desde Editar, en JPG o PNG.` : undefined });
      } catch {
        marcar(f.fila, { estado: "fallo", texto: "Revisa tu conexión y vuelve a presionar Guardar." });
      }
    }
    await finishImportAction().catch(() => undefined);
    setGuardando(false);
  }

  const porGrupo = (g: Grupo) => filas.filter((f) => grupoDe(f) === g).length;
  const conError = porGrupo("corregir");
  const guardadas = filas.filter((f) => avance[f.fila]?.estado === "guardada").length;
  const porGuardar = filas.filter(seGuarda).length;
  const retenidas = publicar ? filas.filter((f) => f.direccion && marcadas.has(f.fila) && avance[f.fila]?.estado !== "guardada").length : 0;
  const termino = guardadas > 0 && !guardando;
  const orden = GRUPOS.map((g) => g.key);
  const visibles = filas
    .filter((f) => filtro === "todas" || grupoDe(f) === filtro)
    .sort((a, b) => orden.indexOf(grupoDe(a)) - orden.indexOf(grupoDe(b)) || a.fila - b.fila);
  const marcables = visibles.filter((f) => !f.errores.length && avance[f.fila]?.estado !== "guardada");
  const todasMarcadas = marcables.length > 0 && marcables.every((f) => marcadas.has(f.fila));
  const repartidas = fotos.length - reparto.sinPropiedad.length;
  const zona = (activa: boolean) => `mt-3 flex min-h-32 flex-1 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-4 text-center transition-colors ${activa ? "border-accent bg-accent-light" : "border-line bg-surface"}`;
  const enlace = "min-h-9 cursor-pointer text-[0.9rem] font-semibold text-navy underline underline-offset-4 disabled:opacity-50";
  const celda = (activa: boolean) => `flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 ${activa ? "bg-accent-light" : ""}`;

  return (
    <div className="container-v py-8">
      <PropTabs active="propiedades" />
      <Link href="/admin/propiedades" className="mb-3 inline-flex min-h-9 items-center gap-1.5 text-[0.88rem] font-semibold text-navy hover:underline">
        <ArrowLeft className="h-4 w-4" /> Propiedades
      </Link>
      <h1 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">Subir propiedades desde Excel</h1>
      <p className="mt-1 text-[0.95rem] text-ink">Da de alta varias a la vez. Antes de guardar revisas cómo quedó cada una.</p>

      {res ? (
        <div className="mt-5 grid divide-y-2 divide-line rounded-2xl border-2 border-line bg-white lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.3fr)] lg:divide-x-2 lg:divide-y-0">
          <div className={celda(false)}>
            <a href="/api/admin/propiedades-importar" download className={`${SECUNDARIO} px-3!`}>
              <Download className="h-4 w-4" /> Descargar plantilla
            </a>
          </div>
          <Receptor clase={(e) => `${celda(e)} justify-between`} alSoltar={(d) => void abrirExcel(d.files[0])}>
            <p className="inline-flex min-w-0 items-center gap-2 text-[0.92rem] font-semibold text-navy">
              <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-700" /> <span className="truncate">{archivo}</span>
            </p>
            <button type="button" disabled={leyendo || guardando} onClick={() => excelRef.current?.click()} className={`${SECUNDARIO} px-3!`}>
              {leyendo && <Loader2 className="h-4 w-4 animate-spin" />} {leyendo ? "Leyendo…" : "Cambiar archivo"}
            </button>
          </Receptor>
          <Receptor clase={(e) => `${celda(e)} justify-between max-sm:hidden`} alSoltar={(d) => void leerArrastre(d.items).then(agregarFotos)}>
            <p className="text-[0.92rem] font-semibold text-navy">
              {abriendo ? "Abriendo fotos…" : fotos.length ? `${repartidas} de ${cuenta(fotos.length, "foto acomodada", "fotos acomodadas")}` : "Sin fotos todavía"}
            </p>
            <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {fotos.length > 0 && <button type="button" disabled={guardando} onClick={() => setFotos([])} className={enlace}>Quitar</button>}
              <button type="button" disabled={guardando || abriendo} onClick={() => fotosRef.current?.click()} className={enlace}>Fotos sueltas</button>
              <button type="button" disabled={guardando || abriendo} onClick={() => carpetaRef.current?.click()} className={`${SECUNDARIO} px-3!`}>
                <FolderOpen className="h-4 w-4" /> Elegir carpeta
              </button>
            </span>
          </Receptor>
        </div>
      ) : (
        <div className="mt-5 grid divide-y-2 divide-line overflow-hidden rounded-2xl border-2 border-line bg-white lg:grid-cols-3 lg:divide-x-2 lg:divide-y-0">
          <Paso n={1} titulo="Descarga la plantilla">
            <p className="mt-2 text-[0.92rem] leading-relaxed text-ink">
              Un renglón por propiedad. Lo obligatorio va en naranja; lo demás puede quedar vacío:
            </p>
            <p className="mt-2 text-[0.92rem] font-semibold leading-relaxed text-navy">Título, sección del sitio, tipo de inmueble, estado y ciudad.</p>
            <div className="mt-auto pt-4">
              <a href="/api/admin/propiedades-importar" download className={`${SECUNDARIO} w-full`}>
                <Download className="h-4 w-4" /> Descargar plantilla
              </a>
            </div>
          </Paso>

          <Paso n={2} titulo="Sube el Excel lleno">
            <p className="mt-2 text-[0.92rem] leading-relaxed text-ink">Todavía no se guarda nada: primero ves cómo quedó cada una.</p>
            <Receptor clase={zona} alSoltar={(d) => void abrirExcel(d.files[0])}>
              <button type="button" disabled={leyendo} onClick={() => excelRef.current?.click()} className={`${PRIMARIO} w-full max-w-60`}>
                {leyendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
                {leyendo ? "Leyendo…" : "Elegir archivo"}
              </button>
              <p className="text-[0.88rem] text-ink"><span className="max-sm:hidden">o arrástralo aquí. </span>Excel (.xlsx) o CSV</p>
            </Receptor>
          </Paso>

          <Paso n={3} titulo="Agrega las fotos" extra="Opcional">
            <p className="mt-2 text-[0.92rem] leading-relaxed text-ink max-sm:hidden">
              Una carpeta por propiedad, con el mismo nombre que pusiste en <strong className="text-navy">Clave de fotos</strong>. Se acomodan solas.
            </p>
            <p className="mt-2 text-[0.92rem] leading-relaxed text-ink sm:hidden">
              Desde el celular, agrégalas con el botón Fotos de cada propiedad después de subir el Excel.
            </p>
            <Receptor clase={(e) => `${zona(e)} max-sm:hidden`} alSoltar={(d) => void leerArrastre(d.items).then(agregarFotos)}>
              <button type="button" disabled={abriendo} onClick={() => carpetaRef.current?.click()} className={`${SECUNDARIO} w-full max-w-60`}>
                {abriendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderOpen className="h-4 w-4" />}
                {abriendo ? "Abriendo fotos…" : fotos.length ? cuenta(fotos.length, "foto elegida", "fotos elegidas") : "Elegir carpeta"}
              </button>
              <p className="text-[0.88rem] text-ink">
                o arrástrala aquí · <button type="button" disabled={abriendo} onClick={() => fotosRef.current?.click()} className={enlace}>Fotos sueltas</button>
              </p>
            </Receptor>
          </Paso>
        </div>
      )}
      <input ref={excelRef} type="file" aria-label="Archivo de Excel" accept=".xlsx,.csv" hidden onChange={(e) => void abrirExcel(e.target.files?.[0])} />
      <input ref={carpetaRef} type="file" aria-label="Carpeta de fotos" multiple hidden onChange={(e) => { void agregarFotos(deInput(e.target.files)); e.target.value = ""; }} />
      <input ref={fotosRef} type="file" aria-label="Fotos" accept="image/*" multiple hidden onChange={(e) => { void agregarFotos(deInput(e.target.files)); e.target.value = ""; }} />

      {ilegibles.length > 0 && (
        <p role="alert" className="mt-4 rounded-xl border-2 border-red-700 bg-white px-4 py-3 text-[0.95rem] text-navy">
          <strong className="text-red-800">{cuenta(ilegibles.length, "foto no se puede abrir", "fotos no se pueden abrir")}:</strong> {ilegibles.slice(0, 4).join(", ")}
          {ilegibles.length > 4 && ` y ${ilegibles.length - 4} más`}. Expórtalas en JPG y agrégalas de nuevo.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-xl border-2 border-red-700 bg-white px-4 py-3 text-[0.95rem] font-semibold text-red-800">{error}</p>
      )}

      <input
        ref={filaRef}
        type="file"
        aria-label="Fotos de la propiedad"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void agregarAFila(filaActual.current, deInput(e.target.files));
          e.target.value = "";
        }}
      />

      {res && (
        <div ref={revision} className="mt-6 scroll-mt-20 rounded-2xl border-2 border-line bg-white">
          <div className="border-b-2 border-line px-5 py-4">
            {termino ? (
              <>
                <h2 className="flex items-center gap-2 text-[1.15rem] font-bold text-navy">
                  <Check className="h-6 w-6 text-emerald-700" />
                  {cuenta(guardadas, "propiedad guardada", "propiedades guardadas")}{publicar ? " y en el sitio" : " como borrador"}
                </h2>
                {conError > 0 && (
                  <p className="mt-1 text-[0.95rem] text-ink">
                    {conError === 1 ? "Falta 1 por corregir" : `Faltan ${conError} por corregir`} en tu Excel. Al volver a subirlo, las que ya guardaste no se duplican.
                  </p>
                )}
              </>
            ) : (
              <>
                <h2 className="text-[1.15rem] font-bold text-navy">Revisa antes de guardar</h2>
                {conError > 0 && <p className="mt-0.5 text-[0.95rem] text-ink">Lo que está por corregir se cambia en tu Excel y se vuelve a subir. Las demás ya se pueden guardar.</p>}
                {res.sobrantes > 0 && <p className="mt-1 text-[0.95rem] font-semibold text-red-800">El archivo trae {res.sobrantes} propiedades de más. Súbelas en otro archivo: el máximo es de 300.</p>}
                {res.ignoradas.length > 0 && <p className="mt-1 text-[0.95rem] text-ink">Columnas que no se usan: {res.ignoradas.join(", ")}.</p>}
                {reparto.sinPropiedad.length > 0 && (
                  <p className="mt-1 text-[0.95rem] text-ink">
                    <strong className="text-navy">{cuenta(reparto.sinPropiedad.length, "foto no coincide", "fotos no coinciden")} con ninguna clave:</strong>{" "}
                    {reparto.sinPropiedad.slice(0, 4).map((f) => f.ruta.replace(/^\//, "")).join(", ")}
                    {reparto.sinPropiedad.length > 4 && ` y ${reparto.sinPropiedad.length - 4} más`}. Agrégalas con el botón Fotos de cada propiedad.
                  </p>
                )}
              </>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {[{ key: "todas" as const, label: "Todas", n: filas.length }, ...GRUPOS.map((g) => ({ key: g.key, label: g.label, n: porGrupo(g.key) })).filter((g) => g.n > 0)].map((g) => (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={filtro === g.key}
                  onClick={() => setFiltro(g.key)}
                  className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border-2 px-3.5 text-[0.9rem] font-semibold transition-colors ${filtro === g.key ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:bg-surface"}`}
                >
                  {g.label} <span className="tabular-nums">{g.n}</span>
                </button>
              ))}
            </div>
          </div>

          {marcables.length > 1 && (
            <label className="flex cursor-pointer items-center gap-3 border-b-2 border-line bg-surface px-5 py-2.5 text-[0.92rem] font-semibold text-navy">
              <input
                type="checkbox"
                checked={todasMarcadas}
                disabled={guardando}
                onChange={() => setMarcadas((cur) => { const n = new Set(cur); marcables.forEach((f) => (todasMarcadas ? n.delete(f.fila) : n.add(f.fila))); return n; })}
                className="h-5 w-5 cursor-pointer accent-navy"
              />
              {todasMarcadas ? "Desmarcar todas" : "Marcar todas"}
            </label>
          )}

          <ul className="divide-y-2 divide-line">
            {visibles.map((f) => {
              const a = avance[f.fila];
              const p = f.errores.length ? null : buildProperty(f.draft);
              const suyas = fotosDe(f);
              const hecha = a?.estado === "guardada";
              const bloqueada = f.errores.length > 0 || guardando || hecha;
              const datos = p ? resumen(p) : "";
              return (
                <li key={f.fila} className="px-5 py-3.5">
                  <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 lg:grid-cols-[1.75rem_minmax(0,1fr)_10rem_7.5rem_7.5rem] lg:items-center">
                    <input
                      type="checkbox"
                      aria-label={`Incluir ${f.draft.title || `la fila ${f.fila}`}`}
                      checked={marcadas.has(f.fila) && !f.errores.length}
                      disabled={bloqueada}
                      onChange={() => setMarcadas((cur) => { const s = new Set(cur); if (!s.delete(f.fila)) s.add(f.fila); return s; })}
                      className="mt-0.5 h-5 w-5 cursor-pointer accent-navy disabled:cursor-not-allowed disabled:opacity-40 lg:mt-0"
                    />
                    <div className="flex min-w-0 gap-3">
                      {suyas[0] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={suyas[0].mini} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-line object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[0.98rem] font-semibold leading-snug text-navy">{f.draft.title || "Sin título"}</p>
                        <p className="text-[0.9rem] text-ink">
                          {[
                            `Fila ${f.fila}`,
                            f.draft.tipo && tipoLabel[f.draft.tipo],
                            f.draft.categoria && categoriaInfo[f.draft.categoria].label,
                            [f.draft.city, f.draft.estado && stateName(f.draft.estado)].filter(Boolean).join(", "),
                          ].filter(Boolean).join(" · ")}
                        </p>
                        {datos && <p className="text-[0.9rem] text-ink">{datos}</p>}
                        {f.errores.map((e) => <p key={e} className="mt-0.5 text-[0.92rem] font-semibold text-red-800">{e}</p>)}
                        {!hecha && f.existe && <p className="mt-0.5 text-[0.92rem] text-ink">Hay una con el mismo título y ciudad. Márcala solo si es otra distinta.</p>}
                        {!hecha && f.avisos.map((e) => <p key={e} className="mt-0.5 text-[0.92rem] font-semibold text-[#b4541f]">{e}</p>)}
                        {!hecha && f.notas.map((e) => <p key={e} className="mt-0.5 text-[0.9rem] text-ink">{e}</p>)}
                        {a?.texto && <p className={`mt-0.5 text-[0.92rem] font-semibold ${a.estado === "guardando" ? "text-ink" : "text-red-800"}`}>{a.texto}</p>}
                      </div>
                    </div>
                    <p className="col-start-2 text-[0.95rem] font-semibold text-navy lg:col-start-auto lg:text-right">{p ? priceLabel(p) : ""}</p>
                    <div className="col-start-2 flex items-center gap-3 lg:contents">
                      {hecha || f.errores.length ? (
                        <span className="max-lg:hidden" />
                      ) : (
                        <button
                          type="button"
                          disabled={guardando || abriendo}
                          aria-expanded={suyas.length ? abierta === f.fila : undefined}
                          onClick={() => {
                            if (suyas.length) return setAbierta(abierta === f.fila ? null : f.fila);
                            filaActual.current = idFotos(f);
                            filaRef.current?.click();
                          }}
                          className={`${SECUNDARIO} min-h-10! px-3!`}
                        >
                          <ImagePlus className="h-4 w-4" /> {suyas.length ? cuenta(suyas.length, "foto", "fotos") : "Fotos"}
                        </button>
                      )}
                      <span className="lg:justify-self-end"><Pill f={f} a={a} /></span>
                    </div>
                  </div>
                  {abierta === f.fila && !hecha && suyas.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2.5 rounded-xl bg-surface p-3 lg:ml-10">
                      {suyas.map((x, i) => (
                        <div key={x.id} className="relative h-24 w-24 overflow-hidden rounded-lg border border-line">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={x.mini} alt={x.file.name} className="h-full w-full object-cover" />
                          {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-navy py-0.5 text-center text-[0.78rem] font-semibold text-white">Portada</span>}
                          <button
                            type="button"
                            disabled={guardando}
                            aria-label={`Quitar ${x.file.name}`}
                            onClick={() => setQuitadas((cur) => new Set(cur).add(x.id))}
                            className="absolute right-1 top-1 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white text-navy shadow"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        disabled={guardando || abriendo}
                        onClick={() => { filaActual.current = idFotos(f); filaRef.current?.click(); }}
                        className="grid h-24 w-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-line bg-white text-[0.88rem] font-semibold text-navy"
                      >
                        Agregar
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t-2 border-line bg-surface px-5 py-4">
            {porGuardar + retenidas === 0 && termino ? (
              <span />
            ) : (
              <fieldset disabled={guardando} className="flex flex-wrap gap-x-5 gap-y-2 text-[0.95rem] text-navy">
                <legend className="sr-only">Cómo se guardan</legend>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="modo" checked={!publicar} onChange={() => setPublicar(false)} className="h-5 w-5 accent-navy" />
                  <span><strong>Borrador</strong>, solo las ve el equipo</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2">
                  <input type="radio" name="modo" checked={publicar} onChange={() => setPublicar(true)} className="h-5 w-5 accent-navy" />
                  <span><strong>Publicar</strong> en el sitio al guardar</span>
                </label>
                {retenidas > 0 && (
                  <p className="w-full text-[0.92rem] font-semibold text-[#b4541f]">
                    {retenidas === 1 ? "1 cesión no se publica" : `${retenidas} cesiones no se publican`}: quita la dirección del título o guárdala como borrador.
                  </p>
                )}
              </fieldset>
            )}
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              {termino && (
                <Link href={publicar ? "/admin/propiedades" : "/admin/propiedades?ver=borradores"} className={`${porGuardar ? SECUNDARIO : PRIMARIO} flex-1 whitespace-nowrap sm:flex-none`}>
                  {publicar ? "Ver propiedades" : "Ver borradores"}
                </Link>
              )}
              {(porGuardar > 0 || guardadas === 0 || guardando) && (
                <button type="button" onClick={() => void guardar()} disabled={!porGuardar || guardando} className={`${PRIMARIO} flex-1 whitespace-nowrap sm:flex-none`}>
                  {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
                  {guardando ? `Guardando, faltan ${porGuardar}` : publicar ? `Publicar ${cuenta(porGuardar, "propiedad", "propiedades")}` : `Guardar ${cuenta(porGuardar, "borrador", "borradores")}`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
