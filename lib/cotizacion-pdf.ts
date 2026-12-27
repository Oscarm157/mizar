// Secciones configurables de la hoja PDF del cotizador (sin acceso a base: se usa también en el cliente).
// El lote, la mensualidad, la leyenda legal y el contacto salen siempre.

export type Encuadre = "arriba" | "centro" | "abajo";

export type PdfConfig = {
  foto: { activa: boolean; url: string; encuadre: Encuadre; titulo: string; lugar: string };
  ventajas: { activa: boolean; titulo: string; puntos: { titulo: string; texto: string }[] };
  plusvalia: { activa: boolean; pct: number; texto: string };
};

export const FOTOS_PDF = [
  { url: "/img/propiedades/los-venados-terreno.webp", nombre: "Terreno" },
  { url: "/img/propiedades/los-venados.webp", nombre: "Vista aérea" },
];

export const LIMITES_PDF = { titulo: 60, lugar: 90, puntoTitulo: 45, puntoTexto: 90, texto: 180, puntos: 6, pct: 15 };

/** Diseño original: lo que sale si el equipo no ha guardado otro. */
export const PDF_ORIGINAL: PdfConfig = {
  foto: {
    activa: true,
    url: FOTOS_PDF[0].url,
    encuadre: "centro",
    titulo: "Desarrollo Los Venados",
    lugar: "Blvd. 2000, por la salida a Tecate, Tijuana, B.C.",
  },
  ventajas: {
    activa: true,
    titulo: "Por qué Los Venados",
    puntos: [
      { titulo: "Terreno con escritura", texto: "Propiedad privada, no es ejido." },
      { titulo: "Financiamiento directo", texto: "Sin banco y sin revisión de buró." },
      { titulo: "Mensualidades fijas sin intereses", texto: "Pagas lo mismo cada mes, hasta en 120 meses." },
      { titulo: "Apartas desde 10% de enganche", texto: "El resto se reparte en el plazo que elijas." },
    ],
  },
  plusvalia: {
    activa: true,
    pct: 4,
    texto: "La plusvalía es lo que sube de valor un terreno con los años. Así se vería el valor de tu lote:",
  },
};

const BLOB = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s"'<>]+$/i;

/** Limpia y acota lo guardado; lo que falte o no sea válido toma el valor original. */
export function normalizarPdf(raw: unknown): PdfConfig {
  const r = (raw ?? {}) as { [K in keyof PdfConfig]?: Partial<PdfConfig[K]> };
  const o = PDF_ORIGINAL;
  const L = LIMITES_PDF;
  const limpio = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
  const url = typeof r.foto?.url === "string" ? r.foto.url : "";
  const enc = r.foto?.encuadre;
  const pct = Number(r.plusvalia?.pct ?? o.plusvalia.pct);
  const puntos = Array.isArray(r.ventajas?.puntos)
    ? r.ventajas.puntos
        .map((p) => ({ titulo: limpio(p?.titulo, L.puntoTitulo), texto: limpio(p?.texto, L.puntoTexto) }))
        .filter((p) => p.titulo || p.texto)
        .slice(0, L.puntos)
    : o.ventajas.puntos;
  return {
    foto: {
      activa: r.foto?.activa !== false,
      url: FOTOS_PDF.some((f) => f.url === url) || BLOB.test(url) ? url : o.foto.url,
      encuadre: enc === "arriba" || enc === "abajo" ? enc : "centro",
      titulo: limpio(r.foto?.titulo, L.titulo) || o.foto.titulo,
      lugar: typeof r.foto?.lugar === "string" ? limpio(r.foto.lugar, L.lugar) : o.foto.lugar,
    },
    ventajas: {
      activa: r.ventajas?.activa !== false,
      titulo: limpio(r.ventajas?.titulo, L.titulo) || o.ventajas.titulo,
      puntos,
    },
    plusvalia: {
      activa: r.plusvalia?.activa !== false,
      pct: Number.isFinite(pct) ? Math.min(L.pct, Math.max(0, pct)) : o.plusvalia.pct,
      texto: typeof r.plusvalia?.texto === "string" ? limpio(r.plusvalia.texto, L.texto) : o.plusvalia.texto,
    },
  };
}
