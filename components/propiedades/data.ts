import type { PropertyStatus } from "@/lib/schema";

export type { PropertyStatus };

// Pestaña del sitio donde vive la propiedad. El orden es el del menú.
export type Categoria =
  | "entrega-inmediata"
  | "desarrollo"
  | "terreno"
  | "compra-venta"
  | "cesion";

/** Qué datos pide el formulario de un tipo creado por el equipo. */
export type ClaseTipo = "vivienda" | "hospedaje" | "comercial" | "suelo";

/** Los tipos del equipo llevan su clase en el valor ("vivienda.villa"): basta el valor para saber qué datos aplican. */
export type TipoInmueble =
  | `${ClaseTipo}.${string}`
  | "residencia"
  | "casa"
  | "departamento"
  | "lote"
  | "macrolote"
  | "terreno"
  | "local"
  | "edificio"
  | "hotel"
  | "otro";

export type Moneda = "MXN" | "USD";

export type CategoriaInfo = {
  value: Categoria;
  label: string;
  short: string;
  href: string;
  tagline: string;
};

export const CATEGORIAS: CategoriaInfo[] = [
  {
    value: "entrega-inmediata",
    label: "Entregas inmediatas",
    short: "Entrega inmediata",
    href: "/entregas-inmediatas",
    tagline: "Casas y departamentos disponibles para compra-venta sin complicaciones.",
  },
  {
    value: "desarrollo",
    label: "Desarrollos",
    short: "Desarrollo",
    href: "/desarrollos",
    tagline: "Lotes urbanizados con enganche desde 10% y hasta 10 años para pagar.",
  },
  {
    value: "terreno",
    label: "Terrenos",
    short: "Terreno",
    href: "/terrenos",
    tagline: "Terrenos y macrolotes para construir, invertir o desarrollar.",
  },
  {
    value: "compra-venta",
    label: "Compra-venta",
    short: "Compra-venta",
    href: "/compra-venta",
    tagline: "Propiedades en venta tradicional con escrituras en orden.",
  },
  {
    value: "cesion",
    label: "Cesiones de derechos",
    short: "Cesión de derechos",
    href: "/cesiones",
    tagline: "Remates hipotecarios con descuento sobre valor de mercado, de contado.",
  },
];

export const categoriaInfo = Object.fromEntries(
  CATEGORIAS.map((c) => [c.value, c])
) as Record<Categoria, CategoriaInfo>;

export const TIPOS: { value: TipoInmueble; label: string }[] = [
  { value: "residencia", label: "Residencia" },
  { value: "casa", label: "Casa" },
  { value: "departamento", label: "Departamento" },
  { value: "lote", label: "Lote" },
  { value: "macrolote", label: "Macrolote" },
  { value: "terreno", label: "Terreno" },
  { value: "local", label: "Local comercial" },
  { value: "edificio", label: "Edificio" },
  { value: "hotel", label: "Hotel" },
  { value: "otro", label: "Otro" },
];

/** Tipo creado por el equipo en Propiedades, Tipos de propiedad. */
export type TipoPropio = { value: TipoInmueble; label: string };

export const CLASES_TIPO: { value: ClaseTipo; label: string; como: string; ejemplo: string; datos: string[] }[] = [
  { value: "vivienda", label: "Vivienda", como: "Para vivir, como una casa", ejemplo: "villa, penthouse, dúplex", datos: ["recámaras", "baños", "m² de construcción", "estacionamientos", "m² de terreno"] },
  { value: "hospedaje", label: "Hospedaje", como: "Para recibir huéspedes, como un hotel", ejemplo: "hostal, cabañas, motel", datos: ["habitaciones", "baños", "m² de construcción", "estacionamientos", "m² de terreno"] },
  { value: "comercial", label: "Comercial", como: "Para negocio, como un local", ejemplo: "bodega, oficina, plaza", datos: ["m² de construcción", "estacionamientos", "m² de terreno"] },
  { value: "suelo", label: "Terreno", como: "Solo el terreno, sin construcción", ejemplo: "rancho, parcela, huerto", datos: ["m² de terreno", "desarrollo", "manzana", "lote"] },
];

const CLASE_BASE: Record<string, ClaseTipo> = {
  residencia: "vivienda", casa: "vivienda", departamento: "vivienda", hotel: "hospedaje",
  local: "comercial", edificio: "comercial", otro: "comercial", lote: "suelo", macrolote: "suelo", terreno: "suelo",
};
export const claseTipo = (tipo: string): ClaseTipo =>
  CLASE_BASE[tipo] ?? CLASES_TIPO.find((c) => tipo.startsWith(`${c.value}.`))?.value ?? "comercial";

const tipoLabel = Object.fromEntries(TIPOS.map((t) => [t.value, t.label])) as Record<string, string>;

/** Nombre del tipo de una propiedad; los del equipo ya vienen resueltos desde el servidor. */
export const nombreTipo = (p: { tipo: string; tipoNombre?: string }) => tipoLabel[p.tipo] ?? p.tipoNombre ?? "Propiedad";

/** Los de siempre y los del equipo, con "Otro" al final. */
export const todosLosTipos = (propios: TipoPropio[]) => [...TIPOS.filter((t) => t.value !== "otro"), ...propios, ...TIPOS.filter((t) => t.value === "otro")];

/** El mismo dato se llama distinto en un hotel. */
export const cuartosLabel = (tipo: string) =>
  claseTipo(tipo) === "hospedaje"
    ? { largo: "Habitaciones", uno: "habitación", varios: "habitaciones", corto: "hab." }
    : { largo: "Recámaras", uno: "recámara", varios: "recámaras", corto: "rec." };

// Etapas del juicio para cesiones de derechos (texto que ya usaba el sitio).
export const ETAPAS_LEGALES = [
  "Etapa Inicial (10% - 20% de Avance Legal)",
  "Etapa Intermedia (30% - 60% de Avance Legal)",
  "Etapa Final (70% - 90% de Avance Legal)",
  "Compra-Venta Con Posesión (Inmediato)",
  "Compra-Venta Sin Posesión",
];

export type PropertyPhoto = {
  src: string;
  caption?: string;
};

export type PropertyAdvisor = {
  name: string;
  role: string;
  phone: string;
  email: string;
  photo: string;
};

export type Property = {
  id: string;
  slug: string;
  status: PropertyStatus;
  categoria: Categoria;
  tipo: TipoInmueble;
  /** Nombre visible cuando el tipo lo creó el equipo. */
  tipoNombre?: string;
  title: string;
  estado: string; // slug del estado
  city: string;
  zona?: string;
  desarrollo?: string;
  manzana?: string;
  lote?: string;
  terrenoM2?: number;
  construccionM2?: number;
  recamaras?: number;
  banos?: string;
  estacionamientos?: number;
  moneda: Moneda;
  precio?: number;
  precioM2?: number;
  valorEstimado?: number;
  descuentoPct?: number;
  financiamiento: boolean;
  enganchePct?: number;
  plazoMeses?: number;
  plusvaliaPct?: number;
  etapaLegal?: string;
  destacado: boolean;
  sort: number;
  image: string;
  photos?: PropertyPhoto[];
  description?: string;
  features?: string[];
  mapUrl?: string;
  /** Cómo se muestra el mapa en la ficha; sin valor, depende de la categoría. */
  mapMode?: "exacto" | "zona" | "oculto";
  mapRadiusM?: number;
  videoUrl?: string;
  brochureName?: string;
  brochureUrl?: string;
  advisorId?: string;
  advisor?: PropertyAdvisor;
};

// ---------- formato ----------

export function formatMoney(n: number, moneda: Moneda = "MXN"): string {
  const s = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(n);
  return moneda === "USD" ? `$${s} USD` : `$${s}`;
}

/** Monto sin sufijo de moneda ($40,000): para cifras grandes donde la moneda va aparte. */
export function formatAmount(n: number): string {
  return `$${new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(n)}`;
}

export function formatM2(n?: number): string | undefined {
  if (n === undefined || n === null || n === 0) return undefined;
  return `${new Intl.NumberFormat("es-MX").format(n)} m²`;
}

/** "2.0" → "2", "2.5" → "2.5". La base guarda los baños con decimal. */
export function formatBanos(b?: string | number | null): string | undefined {
  if (b === undefined || b === null || b === "") return undefined;
  const n = Number(b);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return String(Math.round(n * 2) / 2);
}

/** Precio total: el capturado o, si es lote/terreno con precio por m², el calculado. */
export function totalPrice(p: Pick<Property, "precio" | "precioM2" | "terrenoM2">): number | undefined {
  if (p.precio) return p.precio;
  if (p.precioM2 && p.terrenoM2) return p.precioM2 * p.terrenoM2;
  return undefined;
}

export function priceLabel(p: Property): string {
  const total = totalPrice(p);
  if (total) return formatMoney(total, p.moneda);
  if (p.precioM2) return `${formatMoney(p.precioM2, p.moneda)} / m²`;
  return "Precio a consultar";
}

/** Mensualidad simple: (total - enganche) / plazo. Sin intereses, como lo maneja el desarrollador. */
export function monthlyPayment(p: Property): number | undefined {
  const total = totalPrice(p);
  if (!p.financiamiento || !total || !p.plazoMeses) return undefined;
  const enganche = total * ((p.enganchePct ?? 10) / 100);
  return (total - enganche) / p.plazoMeses;
}
