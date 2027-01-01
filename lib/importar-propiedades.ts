import { CATEGORIAS, ETAPAS_LEGALES, todosLosTipos, type TipoPropio } from "@/components/propiedades/data";
import { buildProperty, emptyDraft, missingFields, type Draft } from "@/components/admin/propertyDraft";
import { STATES } from "@/lib/mexicoStates";

// Alta masiva desde Excel: una sola definición de columnas para generar la
// plantilla y para leer el archivo que regresan. Las columnas se reconocen por
// su encabezado, así que pueden moverlas o borrar las que no usen.

type Tipo = "texto" | "lista" | "numero" | "porcentaje" | "decimal" | "sino" | "puntos";

export type Columna = {
  campo: keyof Draft | "clave" | "asesor";
  titulo: string;
  tipo: Tipo;
  obligatoria?: boolean;
  ayuda: string;
  ancho: number;
  lista?: "seccion" | "tipo" | "estado" | "moneda" | "etapa" | "sino" | "asesor";
};

export const COLUMNAS: Columna[] = [
  { campo: "title", titulo: "Título", tipo: "texto", obligatoria: true, ancho: 34, ayuda: "Nombre que verá el cliente. En cesiones de derechos no incluyas la dirección exacta." },
  { campo: "categoria", titulo: "Sección del sitio", tipo: "lista", lista: "seccion", obligatoria: true, ancho: 22, ayuda: "Sección en la que se publica: Entregas inmediatas, Desarrollos, Terrenos, Compra-venta o Cesiones de derechos." },
  { campo: "tipo", titulo: "Tipo de inmueble", tipo: "lista", lista: "tipo", obligatoria: true, ancho: 18, ayuda: "Elige de la lista." },
  { campo: "estado", titulo: "Estado", tipo: "lista", lista: "estado", obligatoria: true, ancho: 20, ayuda: "Elige de la lista." },
  { campo: "city", titulo: "Ciudad", tipo: "texto", obligatoria: true, ancho: 18, ayuda: "Ejemplo: Tijuana." },
  { campo: "clave", titulo: "Clave de fotos", tipo: "texto", ancho: 16, ayuda: "Nombre corto que identifica a la propiedad, por ejemplo CASA01. La carpeta con sus fotos debe llevar el mismo nombre para asignarlas automáticamente." },
  { campo: "zona", titulo: "Colonia o zona", tipo: "texto", ancho: 20, ayuda: "Colonia, fraccionamiento o zona." },
  { campo: "moneda", titulo: "Moneda", tipo: "lista", lista: "moneda", ancho: 11, ayuda: "MXN para pesos o USD para dólares. Vacío se toma como MXN." },
  { campo: "precio", titulo: "Precio total", tipo: "numero", ancho: 15, ayuda: "Solo el número. Si se deja vacío y se indican el precio por m² y el terreno, se calcula." },
  { campo: "precioM2", titulo: "Precio por m²", tipo: "numero", ancho: 14, ayuda: "Solo el número." },
  { campo: "terrenoM2", titulo: "Terreno (m²)", tipo: "numero", ancho: 13, ayuda: "Superficie del terreno, sin decimales." },
  { campo: "construccionM2", titulo: "Construcción (m²)", tipo: "numero", ancho: 17, ayuda: "Metros construidos. No aplica para lotes y terrenos." },
  { campo: "recamaras", titulo: "Recámaras", tipo: "numero", ancho: 12, ayuda: "Casas, residencias y departamentos. En hoteles, las habitaciones." },
  { campo: "banos", titulo: "Baños", tipo: "decimal", ancho: 9, ayuda: "Admite medios baños: 2.5." },
  { campo: "estacionamientos", titulo: "Estacionamientos", tipo: "numero", ancho: 17, ayuda: "Número de lugares." },
  { campo: "desarrollo", titulo: "Desarrollo", tipo: "texto", ancho: 18, ayuda: "Solo para lotes, terrenos y desarrollos." },
  { campo: "manzana", titulo: "Manzana", tipo: "texto", ancho: 10, ayuda: "Solo para lotes, terrenos y desarrollos." },
  { campo: "lote", titulo: "Lote", tipo: "texto", ancho: 9, ayuda: "Solo para lotes, terrenos y desarrollos." },
  { campo: "valorEstimado", titulo: "Valor estimado de mercado", tipo: "numero", ancho: 25, ayuda: "Con este valor y el precio se calcula el descuento." },
  { campo: "descuentoPct", titulo: "Descuento (%)", tipo: "porcentaje", ancho: 14, ayuda: "Si queda vacío se calcula con el valor de mercado." },
  { campo: "financiamiento", titulo: "Financiamiento directo", tipo: "sino", lista: "sino", ancho: 21, ayuda: "Sí o No. Vacío se toma como No." },
  { campo: "enganchePct", titulo: "Enganche (%)", tipo: "porcentaje", ancho: 13, ayuda: "Solo con financiamiento. Vacío se toma como 10." },
  { campo: "plazoMeses", titulo: "Plazo (meses)", tipo: "numero", ancho: 13, ayuda: "Solo con financiamiento. Vacío se toma como 120." },
  { campo: "plusvaliaPct", titulo: "Plusvalía anual (%)", tipo: "porcentaje", ancho: 18, ayuda: "Solo con financiamiento." },
  { campo: "etapaLegal", titulo: "Etapa legal", tipo: "lista", lista: "etapa", ancho: 40, ayuda: "Solo para cesiones de derechos. Elige de la lista." },
  { campo: "description", titulo: "Descripción", tipo: "texto", ancho: 45, ayuda: "Texto de la ficha." },
  { campo: "features", titulo: "Qué incluye", tipo: "puntos", ancho: 40, ayuda: "Separa cada punto con punto y coma. Ejemplo: Cocina integral; Patio; Escrituras en orden" },
  { campo: "mapUrl", titulo: "Ubicación de Google Maps", tipo: "texto", ancho: 28, ayuda: "Enlace o coordenadas. En cesiones de derechos no se muestra al cliente." },
  { campo: "videoUrl", titulo: "Video (YouTube o Vimeo)", tipo: "texto", ancho: 26, ayuda: "Enlace del video." },
  { campo: "destacado", titulo: "Propiedad TOP", tipo: "sino", lista: "sino", ancho: 15, ayuda: "Sí la coloca en Propiedades TOP. Vacío se toma como No." },
  { campo: "asesor", titulo: "Asesor", tipo: "lista", lista: "asesor", ancho: 24, ayuda: "Persona del equipo que recibe los leads de esta propiedad. Elige de la lista." },
];

export type Asesor = { id: string; name: string };

/** Opciones que se ofrecen en cada lista desplegable (etiqueta y valor guardado). */
export function opciones(asesores: Asesor[], propios: TipoPropio[] = []): Record<NonNullable<Columna["lista"]>, { label: string; value: string }[]> {
  return {
    seccion: CATEGORIAS.map((c) => ({ label: c.label, value: c.value })),
    tipo: todosLosTipos(propios).map((t) => ({ label: t.label, value: t.value })),
    estado: STATES.map((s) => ({ label: s.name, value: s.slug })),
    moneda: [{ label: "MXN", value: "MXN" }, { label: "USD", value: "USD" }],
    etapa: ETAPAS_LEGALES.map((e) => ({ label: e, value: e })),
    sino: [{ label: "Sí", value: "si" }, { label: "No", value: "no" }],
    asesor: asesores.map((a) => ({ label: a.name, value: a.id })),
  };
}

export const MAX_FILAS = 300;

/** Compara sin acentos, mayúsculas ni signos. */
export function norm(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/²/g, "2").replace(/[^a-z0-9]+/g, " ").trim();
}

// Formas habituales de escribir lo mismo.
const SINONIMOS: Record<string, string> = {
  "entrega inmediata": "entrega-inmediata",
  desarrollo: "desarrollo",
  terreno: "terreno",
  "cesion de derechos": "cesion",
  cesion: "cesion",
  cesiones: "cesion",
  remate: "cesion",
  residencias: "residencia",
  "casa residencial": "residencia",
  hoteles: "hotel",
  depa: "departamento",
  depto: "departamento",
  local: "local",
  pesos: "MXN",
  dolares: "USD",
  dls: "USD",
  s: "si",
  x: "si",
  yes: "si",
  n: "no",
  cdmx: "ciudad-de-mexico",
  "estado de mexico": "estado-de-mexico",
  edomex: "estado-de-mexico",
  mexico: "estado-de-mexico",
};

export type Celda = { texto: string; numero?: number; porcentaje?: boolean };

export type FilaImportada = {
  fila: number;
  clave: string;
  draft: Draft;
  errores: string[];
  /** Conviene mirarlos antes de guardar. */
  avisos: string[];
  /** Ajustes menores que se hicieron solos. */
  notas: string[];
  /** Cesión cuyo título parece llevar la dirección: no se puede publicar así. */
  direccion: boolean;
  existe: boolean;
};

export type ResultadoLectura = { filas: FilaImportada[]; ignoradas: string[]; sobrantes: number };

function leerNumero(c: Celda): number | null {
  if (c.numero !== undefined) return c.numero;
  const t = c.texto.replace(/(mxn|usd|pesos|d[oó]lares|dlls?|m2|m²|meses|%|\$|\s)/gi, "");
  // 1,200,000.50 o 1200000: cualquier otra forma es ambigua y se devuelve como error.
  if (!/^\d+(\.\d+)?$|^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) return null;
  return Number(t.replace(/,/g, ""));
}

const PARECE_DIRECCION = /#\s*\d|\bn[uú]m(ero)?\b|\b(calle|av\.?|avenida|blvd\.?|boulevard|calz\.?|calzada|privada|retorno)\s|\d{3,}/i;

/** Convierte la tabla cruda (primera fila con encabezados reconocibles) en borradores. */
export function interpretarTabla(
  tabla: { fila: number; celdas: Celda[] }[],
  asesores: Asesor[],
  existentes: { title: string; city: string }[],
  propios: TipoPropio[] = []
): ResultadoLectura | { error: string } {
  const porTitulo = new Map(COLUMNAS.map((c) => [norm(c.titulo), c]));
  porTitulo.set("pestana", COLUMNAS.find((c) => c.campo === "categoria")!);
  let mapa: (Columna | undefined)[] = [];
  let inicio = -1;
  for (let i = 0; i < Math.min(tabla.length, 10); i++) {
    const m = tabla[i].celdas.map((c) => porTitulo.get(norm(c.texto)));
    if (m.filter(Boolean).length >= 3) {
      mapa = m;
      inicio = i;
      break;
    }
  }
  if (inicio < 0) return { error: "No se reconocieron las columnas. Usa la plantilla y no cambies los títulos de la primera fila." };

  const presentes = new Set(mapa.filter(Boolean).map((c) => c!.campo));
  const faltan = COLUMNAS.filter((c) => c.obligatoria && !presentes.has(c.campo)).map((c) => c.titulo);
  if (faltan.length) return { error: `Al archivo le falta la columna ${faltan.join(", ")}. Descarga de nuevo la plantilla y copia en ella los datos.` };

  const ignoradas = tabla[inicio].celdas.filter((c, i) => c.texto.trim() && !mapa[i]).map((c) => c.texto.trim());
  const ops = opciones(asesores, propios);
  const ya = new Set(existentes.map((e) => `${norm(e.title)}|${norm(e.city)}`));
  const vistas = new Map<string, number>();
  const claves = new Map<string, number>();

  const conDatos = tabla.slice(inicio + 1).filter((r) => r.celdas.some((c, i) => mapa[i] && c.texto.trim()));
  const filas = conDatos.slice(0, MAX_FILAS).map(({ fila, celdas }) => {
    const d: Draft = { ...emptyDraft };
    const errores: string[] = [];
    const avisos: string[] = [];
    const notas: string[] = [];
    const llenas: Columna[] = [];
    let clave = "";
    let financ = "";

    mapa.forEach((col, i) => {
      const c = celdas[i];
      if (!col || !c || !c.texto.trim()) return;
      const texto = c.texto.trim();
      llenas.push(col);
      const set = (v: unknown) => Object.assign(d, { [col.campo]: v });

      if (col.lista) {
        const n = norm(texto);
        const op = ops[col.lista].find((o) => norm(o.label) === n || norm(o.value) === n) ?? ops[col.lista].find((o) => o.value === SINONIMOS[n]);
        if (!op) {
          const sugerencia =
            ops[col.lista].length && ops[col.lista].length <= 10
              ? `Usa ${ops[col.lista].map((o) => o.label).join(", ").replace(/, ([^,]*)$/, " o $1")}.`
              : "Elige una opción con la flecha de la celda.";
          errores.push(col.lista === "asesor" ? `Asesor: "${texto}" no está en el equipo.` : `${col.titulo}: "${texto}" no existe. ${sugerencia}`);
        } else if (col.campo === "asesor") d.advisorId = op.value;
        else if (col.campo === "financiamiento") financ = op.value;
        else if (col.tipo === "sino") set(op.value === "si");
        else set(op.value);
        return;
      }
      if (col.tipo === "numero" || col.tipo === "porcentaje" || col.tipo === "decimal") {
        let n = leerNumero(c);
        if (n === null || n < 0 || n > 2_000_000_000) {
          errores.push(`${col.titulo}: "${texto}" no es un número válido.`);
          return;
        }
        if (col.tipo === "porcentaje") {
          // Excel guarda 10% como 0.1.
          if (c.porcentaje || (n > 0 && n < 1)) n = n * 100;
          if (n > 100) {
            errores.push(`${col.titulo}: no puede ser mayor a 100.`);
            return;
          }
        }
        if (col.tipo !== "decimal") {
          const r = Math.round(n);
          if (Math.abs(r - n) > 0.001) notas.push(`${col.titulo} se redondea a ${r.toLocaleString("es-MX")}.`);
          n = r;
        }
        set(String(n));
        return;
      }
      if (col.tipo === "puntos") {
        d.features = texto.split(/[;\n]+/).map((x) => x.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
        return;
      }
      if (col.campo === "clave") clave = texto;
      else set(texto);
    });

    // Con enganche o plazo capturado se entiende que hay financiamiento.
    d.financiamiento = financ ? financ === "si" : llenas.some((c) => c.campo === "enganchePct" || c.campo === "plazoMeses");
    if (!d.categoria && !errores.some((e) => e.startsWith("Sección"))) errores.push("Falta la sección del sitio.");
    const NOMBRE: Record<string, string> = { título: "Falta el título.", tipo: "Falta el tipo de inmueble.", estado: "Falta el estado.", ciudad: "Falta la ciudad." };
    const COL: Record<string, string> = { tipo: "Tipo de inmueble", estado: "Estado" };
    for (const m of missingFields(d)) {
      if (NOMBRE[m] && !errores.some((e) => COL[m] && e.startsWith(COL[m]))) errores.push(NOMBRE[m]);
    }

    if (!errores.length) {
      const p = buildProperty(d) as unknown as Record<string, unknown>;
      const fuera = llenas.filter((c) => c.campo in p && p[c.campo] === undefined).map((c) => c.titulo);
      if (fuera.length) avisos.push(`No aplica para este tipo de propiedad y no se guarda: ${fuera.join(", ")}.`);
    }
    const direccion = d.categoria === "cesion" && PARECE_DIRECCION.test(d.title);
    if (direccion) avisos.push("El título parece incluir la dirección. En cesiones de derechos debe eliminarse antes de publicar.");

    const id = `${norm(d.title)}|${norm(d.city)}`;
    const existe = Boolean(d.title) && ya.has(id);
    if (d.title && vistas.has(id)) avisos.push(`Mismo título y ciudad que la fila ${vistas.get(id)}.`);
    else vistas.set(id, fila);
    if (clave) {
      const k = norm(clave);
      if (claves.has(k)) errores.push(`Clave de fotos: "${clave}" ya se usa en la fila ${claves.get(k)}.`);
      else claves.set(k, fila);
    }
    return { fila, clave, draft: d, errores, avisos, notas, direccion, existe };
  });

  if (!filas.length) return { error: "El archivo no tiene propiedades. Escribe una por renglón, debajo de los títulos." };
  return { filas, ignoradas, sobrantes: conDatos.length - filas.length };
}

/** Lee CSV con coma, punto y coma o tabulador, respetando comillas. */
export function leerCsv(texto: string): { fila: number; celdas: Celda[] }[] {
  const t = texto.replace(/^\uFEFF/, "");
  const primera = t.split(/\r?\n|\r/, 1)[0];
  const sep = [",", ";", "\t"].reduce((a, b) => (primera.split(b).length > primera.split(a).length ? b : a));
  const filas: string[][] = [[]];
  let campo = "";
  let comillas = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (comillas) {
      if (ch === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (ch === '"') comillas = false;
      else campo += ch;
    } else if (ch === '"' && campo === "") comillas = true;
    else if (ch === sep) {
      filas[filas.length - 1].push(campo);
      campo = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      filas[filas.length - 1].push(campo);
      campo = "";
      filas.push([]);
    } else campo += ch;
  }
  filas[filas.length - 1].push(campo);
  return filas.map((f, i) => ({ fila: i + 1, celdas: f.map((x) => ({ texto: x, porcentaje: /^\s*[\d.]+\s*%\s*$/.test(x) ? false : undefined })) }));
}

/** Reparte fotos entre propiedades por nombre de carpeta o de archivo. */
export function repartirFotos<T extends { ruta: string }>(
  fotos: T[],
  filas: { fila: number; clave: string; titulo: string }[]
): { porFila: Map<number, T[]>; sinPropiedad: T[] } {
  const llaves = filas
    .flatMap((f) => [f.clave, f.titulo].filter(Boolean).map((k) => ({ fila: f.fila, k: norm(k) })))
    .filter((x) => x.k)
    .sort((a, b) => b.k.length - a.k.length);
  const porFila = new Map<number, T[]>();
  const sinPropiedad: T[] = [];
  const orden = [...fotos].sort((a, b) => a.ruta.localeCompare(b.ruta, "es", { numeric: true }));
  for (const f of orden) {
    const partes = f.ruta.split("/").filter(Boolean);
    const nombre = norm((partes.pop() ?? "").replace(/\.\w+$/, ""));
    const carpetas = partes.reverse().map(norm);
    const hit =
      llaves.find((l) => carpetas.includes(l.k)) ?? llaves.find((l) => nombre === l.k || nombre.startsWith(`${l.k} `));
    if (hit) porFila.set(hit.fila, [...(porFila.get(hit.fila) ?? []), f]);
    else sinPropiedad.push(f);
  }
  return { porFila, sinPropiedad };
}

