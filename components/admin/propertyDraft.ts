import {
  type Categoria,
  type Moneda,
  type Property,
  type PropertyStatus,
  type TipoInmueble,
  formatMoney,
} from "@/components/propiedades/data";

// Borrador editable del formulario de propiedades. Todo es string para que los
// inputs sean controlados sin pelear con NaN; se convierte al guardar.

export type DraftPhoto = {
  id: string;
  src: string;
  caption: string;
  isCover: boolean;
};

export type Draft = {
  slug: string;
  title: string;
  status: PropertyStatus;
  categoria: Categoria | "";
  tipo: TipoInmueble | "";
  estado: string;
  city: string;
  zona: string;
  desarrollo: string;
  manzana: string;
  lote: string;
  terrenoM2: string;
  construccionM2: string;
  recamaras: string;
  banos: string;
  estacionamientos: string;
  moneda: Moneda;
  precio: string;
  precioM2: string;
  valorEstimado: string;
  descuentoPct: string;
  financiamiento: boolean;
  enganchePct: string;
  plazoMeses: string;
  plusvaliaPct: string;
  etapaLegal: string;
  destacado: boolean;
  sort: string;
  photos: DraftPhoto[];
  description: string;
  features: string[];
  mapUrl: string;
  /** "" = según la categoría */
  mapMode: "" | "exacto" | "zona" | "oculto";
  mapRadiusKm: string;
  videoUrl: string;
  brochureName: string;
  brochureUrl: string;
  advisorId: string;
};

export const PLACEHOLDER_IMAGE = "/img/placeholder-propiedad.svg";

export const emptyDraft: Draft = {
  slug: "",
  title: "",
  status: "draft",
  categoria: "",
  tipo: "",
  estado: "",
  city: "",
  zona: "",
  desarrollo: "",
  manzana: "",
  lote: "",
  terrenoM2: "",
  construccionM2: "",
  recamaras: "",
  banos: "",
  estacionamientos: "",
  moneda: "MXN",
  precio: "",
  precioM2: "",
  valorEstimado: "",
  descuentoPct: "",
  financiamiento: false,
  enganchePct: "10",
  plazoMeses: "120",
  plusvaliaPct: "",
  etapaLegal: "",
  destacado: false,
  sort: "0",
  photos: [],
  description: "",
  features: [],
  mapUrl: "",
  mapMode: "",
  mapRadiusKm: "2",
  videoUrl: "",
  brochureName: "",
  brochureUrl: "",
  advisorId: "",
};

/** Valores sugeridos al elegir la pestaña, para capturar menos. */
export function categoriaDefaults(c: Categoria): Partial<Draft> {
  switch (c) {
    case "desarrollo":
      return { tipo: "lote", financiamiento: true, enganchePct: "10", plazoMeses: "120" };
    case "terreno":
      return { tipo: "terreno" };
    case "entrega-inmediata":
    case "compra-venta":
      return { tipo: "casa" };
    case "cesion":
      return { tipo: "casa", financiamiento: false };
  }
}

const HABITABLE: TipoInmueble[] = ["casa", "departamento", "edificio", "local", "otro"];
const SUELO: TipoInmueble[] = ["lote", "macrolote", "terreno"];

/** Qué grupos de campos tienen sentido según categoría y tipo. */
export function visibleGroups(d: Draft) {
  const tipo = d.tipo || "casa";
  return {
    construccion: HABITABLE.includes(tipo),
    recamaras: tipo === "casa" || tipo === "departamento",
    lotificacion: SUELO.includes(tipo) || d.categoria === "desarrollo",
    cesion: d.categoria === "cesion",
    descuento: d.categoria === "cesion" || d.categoria === "entrega-inmediata" || d.categoria === "compra-venta",
  };
}

const num = (s: string): number | undefined => {
  const n = Number(String(s).replace(/,/g, ""));
  return s.trim() !== "" && Number.isFinite(n) ? n : undefined;
};

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Total calculado para el aviso del formulario. */
export function draftTotal(d: Draft): number | undefined {
  const precio = num(d.precio);
  if (precio) return precio;
  const pm2 = num(d.precioM2);
  const m2 = num(d.terrenoM2);
  return pm2 && m2 ? pm2 * m2 : undefined;
}

/** Descuento sugerido a partir de valor estimado vs precio. */
export function suggestedDescuento(d: Draft): number | undefined {
  const total = draftTotal(d);
  const valor = num(d.valorEstimado);
  if (!total || !valor || valor <= total) return undefined;
  return Math.round(((valor - total) / valor) * 100);
}

export function draftSummary(d: Draft): string {
  const total = draftTotal(d);
  const parts: string[] = [];
  if (total) parts.push(formatMoney(total, d.moneda));
  else parts.push("Precio a consultar");
  if (d.financiamiento && total) {
    const eng = (total * (num(d.enganchePct) ?? 10)) / 100;
    const plazo = num(d.plazoMeses) ?? 120;
    parts.push(`enganche ${formatMoney(eng, d.moneda)}`);
    parts.push(`${plazo} pagos de ${formatMoney(Math.round((total - eng) / plazo), d.moneda)}`);
  }
  return parts.join(" · ");
}

/** Lo mínimo para guardar (borrador o publicada). */
export function missingFields(d: Draft): string[] {
  const out: string[] = [];
  if (!d.title.trim()) out.push("título");
  if (!d.categoria) out.push("pestaña");
  if (!d.tipo) out.push("tipo");
  if (!d.estado) out.push("estado");
  if (!d.city.trim()) out.push("ciudad");
  return out;
}

export function canSave(d: Draft): boolean {
  return missingFields(d).length === 0;
}

// Construye el Property que se manda al server action.
export function buildProperty(d: Draft): Property {
  const slug = d.slug || slugify(d.title) || "nueva-propiedad";
  // La portada va primero: el server toma la foto 0 como portada.
  const ordered = [...d.photos].sort((a, b) => Number(b.isCover) - Number(a.isCover));
  const g = visibleGroups(d);

  return {
    id: slug,
    slug,
    status: d.status,
    categoria: (d.categoria || "entrega-inmediata") as Categoria,
    tipo: (d.tipo || "casa") as TipoInmueble,
    title: d.title.trim(),
    estado: d.estado,
    city: d.city.trim(),
    zona: d.zona.trim() || undefined,
    desarrollo: g.lotificacion ? d.desarrollo.trim() || undefined : undefined,
    manzana: g.lotificacion ? d.manzana.trim() || undefined : undefined,
    lote: g.lotificacion ? d.lote.trim() || undefined : undefined,
    terrenoM2: num(d.terrenoM2),
    construccionM2: g.construccion ? num(d.construccionM2) : undefined,
    recamaras: g.recamaras ? num(d.recamaras) : undefined,
    banos: g.recamaras ? d.banos.trim() || undefined : undefined,
    estacionamientos: g.construccion ? num(d.estacionamientos) : undefined,
    moneda: d.moneda,
    precio: num(d.precio),
    precioM2: num(d.precioM2),
    valorEstimado: g.descuento ? num(d.valorEstimado) : undefined,
    descuentoPct: g.descuento ? num(d.descuentoPct) ?? suggestedDescuento(d) : undefined,
    financiamiento: d.financiamiento,
    enganchePct: d.financiamiento ? num(d.enganchePct) : undefined,
    plazoMeses: d.financiamiento ? num(d.plazoMeses) : undefined,
    plusvaliaPct: d.financiamiento ? num(d.plusvaliaPct) : undefined,
    etapaLegal: g.cesion ? d.etapaLegal || undefined : undefined,
    destacado: d.destacado,
    sort: num(d.sort) ?? 0,
    image: ordered[0]?.src ?? PLACEHOLDER_IMAGE,
    photos: ordered.length
      ? ordered.map((p) => ({ src: p.src, caption: p.caption.trim() || undefined }))
      : undefined,
    description: d.description.trim() || undefined,
    features: d.features.length ? d.features : undefined,
    mapUrl: d.mapUrl.trim() || undefined,
    mapMode: d.mapMode || undefined,
    mapRadiusM: d.mapMode === "zona" || (!d.mapMode && d.categoria === "cesion") ? (num(d.mapRadiusKm) ?? 2) * 1000 : undefined,
    videoUrl: toEmbedUrl(d.videoUrl.trim()) || undefined,
    brochureName: d.brochureName.trim() || undefined,
    brochureUrl: d.brochureUrl.trim() || undefined,
    advisorId: d.advisorId || undefined,
  };
}

/** Acepta el link normal de YouTube/Vimeo y lo vuelve embebible. */
export function toEmbedUrl(url: string): string {
  if (!url) return "";
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return url;
}

const str = (v: number | string | undefined) => (v === undefined || v === null ? "" : String(v));

// Inverso: carga un Property existente en el borrador.
export function propertyToDraft(p: Property): Draft {
  const src = p.photos?.length ? p.photos : p.image && p.image !== PLACEHOLDER_IMAGE ? [{ src: p.image }] : [];
  const photos: DraftPhoto[] = src
    .filter((ph) => !ph.src.includes("/img/placeholder-"))
    .map((ph, i) => ({
      id: `${p.id}-${i}`,
      src: ph.src,
      caption: ("caption" in ph ? ph.caption : undefined) ?? "",
      isCover: ph.src === p.image,
    }));
  if (photos.length && !photos.some((ph) => ph.isCover)) photos[0].isCover = true;

  return {
    ...emptyDraft,
    slug: p.slug,
    title: p.title,
    status: p.status,
    categoria: p.categoria,
    tipo: p.tipo,
    estado: p.estado,
    city: p.city,
    zona: p.zona ?? "",
    desarrollo: p.desarrollo ?? "",
    manzana: p.manzana ?? "",
    lote: p.lote ?? "",
    terrenoM2: str(p.terrenoM2),
    construccionM2: str(p.construccionM2),
    recamaras: str(p.recamaras),
    banos: p.banos ?? "",
    estacionamientos: str(p.estacionamientos),
    moneda: p.moneda,
    precio: str(p.precio),
    precioM2: str(p.precioM2),
    valorEstimado: str(p.valorEstimado),
    descuentoPct: str(p.descuentoPct),
    financiamiento: p.financiamiento,
    enganchePct: str(p.enganchePct ?? 10),
    plazoMeses: str(p.plazoMeses ?? 120),
    plusvaliaPct: str(p.plusvaliaPct),
    etapaLegal: p.etapaLegal ?? "",
    destacado: p.destacado,
    sort: str(p.sort),
    photos,
    description: p.description ?? "",
    features: p.features ?? [],
    mapUrl: p.mapUrl ?? "",
    mapMode: p.mapMode ?? "",
    mapRadiusKm: str(p.mapRadiusM ? p.mapRadiusM / 1000 : 2),
    videoUrl: p.videoUrl ?? "",
    brochureName: p.brochureName ?? "",
    brochureUrl: p.brochureUrl ?? "",
    advisorId: p.advisorId ?? "",
  };
}
