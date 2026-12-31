// Capa de datos de propiedades y estados (server-only).
// Lee/escribe en `properties`, `property_photos` y `estados` (el asesor es un
// usuario del CRM), y
// reconstruye el shape `Property` que consume el frontend.
//
// Nota: el driver neon-http no soporta transacciones interactivas; se usa
// `db.batch([...])`, que ejecuta el lote como una sola transacción HTTP.
import { effectiveMapMode } from "@/lib/mapa";
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  estados,
  properties,
  propertyPhotos,
  type EstadoRow,
  type PropertyPhotoRow,
  type PropertyRow,
  users,
} from "@/lib/schema";
import { getTiposPropios } from "./tipos-propios";
import type { Categoria, Property, PropertyPhoto, TipoInmueble } from "@/components/propiedades/data";
import { STATES } from "@/lib/mexicoStates";
import demo from "@/data/catalogo-demo.json";

// Modo demostración: sin DATABASE_URL (p. ej. un preview de diseño en Vercel)
// el sitio lee el catálogo exportado en data/catalogo-demo.json y el admin no
// puede guardar. Se regenera con scripts/export-demo.ts.
export const DEMO_MODE = !process.env.DATABASE_URL;
const demoProperties = demo.properties as unknown as Property[];
const demoEstados = demo.estados as unknown as Estado[];

function assertDb(): void {
  if (DEMO_MODE) throw new Error("Modo demostración: no hay base de datos conectada, no se puede guardar.");
}

export type PropertyFilter = {
  categoria?: Categoria;
  tipo?: TipoInmueble;
  estado?: string;
  destacado?: boolean;
  limit?: number;
};

export type PropertyDraft = Omit<Property, "id" | "advisor"> & {
  advisorId?: string | null;
};

const u = <T,>(v: T | null): T | undefined => v ?? undefined;

type AdvisorLite = { id: string; name: string; email: string; phone: string | null };

function rowToProperty(
  row: PropertyRow,
  photos: PropertyPhotoRow[],
  advisor: AdvisorLite | undefined
): Property {
  return {
    id: row.id,
    slug: row.slug,
    status: row.status,
    categoria: row.categoria,
    tipo: row.tipo,
    title: row.title,
    estado: row.estado,
    city: row.city,
    zona: u(row.zona),
    desarrollo: u(row.desarrollo),
    manzana: u(row.manzana),
    lote: u(row.lote),
    terrenoM2: u(row.terrenoM2),
    construccionM2: u(row.construccionM2),
    recamaras: u(row.recamaras),
    banos: u(row.banos),
    estacionamientos: u(row.estacionamientos),
    moneda: row.moneda,
    precio: u(row.precio),
    precioM2: u(row.precioM2),
    valorEstimado: u(row.valorEstimado),
    descuentoPct: u(row.descuentoPct),
    financiamiento: row.financiamiento,
    enganchePct: u(row.enganchePct),
    plazoMeses: u(row.plazoMeses),
    plusvaliaPct: u(row.plusvaliaPct),
    etapaLegal: u(row.etapaLegal),
    destacado: row.destacado,
    sort: row.sort,
    image: row.image,
    photos: photos.length
      ? photos.map((ph) => ({ src: ph.url, caption: ph.caption ?? undefined }))
      : undefined,
    description: u(row.description),
    features: u(row.features),
    mapUrl: u(row.mapUrl),
    mapMode: u(row.mapMode),
    mapRadiusM: u(row.mapRadiusM),
    videoUrl: u(row.videoUrl),
    brochureName: u(row.brochureName),
    brochureUrl: u(row.brochureUrl),
    advisorId: u(row.advisorId),
    advisor: advisor
      ? {
          name: advisor.name,
          role: "Asesor Mizar",
          phone: advisor.phone ?? "",
          email: advisor.email,
          photo: "",
        }
      : undefined,
  };
}

async function assemble(rows: PropertyRow[]): Promise<Property[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const advisorIds = [...new Set(rows.map((r) => r.advisorId).filter((x): x is string => Boolean(x)))];

  const photoRows = await db
    .select()
    .from(propertyPhotos)
    .where(inArray(propertyPhotos.propertyId, ids))
    .orderBy(asc(propertyPhotos.sort));
  const advisorRows = advisorIds.length
    ? await db
        .select({ id: users.id, name: users.name, email: users.email, phone: users.phone })
        .from(users)
        .where(inArray(users.id, advisorIds))
    : [];

  const photosByProp = new Map<string, PropertyPhotoRow[]>();
  for (const ph of photoRows) {
    const list = photosByProp.get(ph.propertyId);
    if (list) list.push(ph);
    else photosByProp.set(ph.propertyId, [ph]);
  }
  const advisorById = new Map(advisorRows.map((a) => [a.id, a]));

  const propios = rows.some((r) => r.tipo.includes(".")) ? new Map((await getTiposPropios()).map((t) => [t.value, t.label])) : null;
  return rows.map((r) => {
    const p = rowToProperty(r, photosByProp.get(r.id) ?? [], r.advisorId ? advisorById.get(r.advisorId) : undefined);
    const nombre = propios?.get(r.tipo);
    return nombre ? { ...p, tipoNombre: nombre } : p;
  });
}

const n = <T,>(v: T | undefined) => (v === undefined || v === "" ? null : v);

function toValues(d: PropertyDraft) {
  return {
    slug: d.slug,
    status: d.status,
    categoria: d.categoria,
    tipo: d.tipo,
    title: d.title,
    estado: d.estado,
    city: d.city,
    zona: n(d.zona),
    desarrollo: n(d.desarrollo),
    manzana: n(d.manzana),
    lote: n(d.lote),
    terrenoM2: n(d.terrenoM2),
    construccionM2: n(d.construccionM2),
    recamaras: n(d.recamaras),
    banos: n(d.banos),
    estacionamientos: n(d.estacionamientos),
    moneda: d.moneda,
    precio: n(d.precio),
    precioM2: n(d.precioM2),
    valorEstimado: n(d.valorEstimado),
    descuentoPct: n(d.descuentoPct),
    financiamiento: d.financiamiento,
    enganchePct: n(d.enganchePct),
    plazoMeses: n(d.plazoMeses),
    plusvaliaPct: n(d.plusvaliaPct),
    etapaLegal: n(d.etapaLegal),
    destacado: d.destacado,
    sort: d.sort ?? 0,
    image: d.photos?.[0]?.src ?? d.image,
    description: n(d.description),
    features: d.features?.length ? d.features : null,
    mapUrl: n(d.mapUrl),
    mapMode: n(d.mapMode),
    mapRadiusM: n(d.mapRadiusM),
    videoUrl: n(d.videoUrl),
    brochureName: n(d.brochureName),
    brochureUrl: n(d.brochureUrl),
    advisorId: d.advisorId ?? null,
  };
}

function photoValues(propertyId: string, photos: PropertyPhoto[] | undefined) {
  return (photos ?? []).map((p, i) => ({
    propertyId,
    url: p.src,
    caption: p.caption ?? null,
    isCover: i === 0,
    sort: i,
  }));
}

// ---------- lectura ----------

// Orden: destacadas, luego orden manual, luego recientes.
const DEFAULT_ORDER = [desc(properties.destacado), asc(properties.sort), desc(properties.createdAt)];

export async function getProperties(opts: PropertyFilter = {}): Promise<Property[]> {
  if (DEMO_MODE) {
    const out = demoProperties.filter(
      (p) =>
        (!opts.categoria || p.categoria === opts.categoria) &&
        (!opts.tipo || p.tipo === opts.tipo) &&
        (!opts.estado || p.estado === opts.estado) &&
        (opts.destacado === undefined || Boolean(p.destacado) === opts.destacado)
    );
    return opts.limit ? out.slice(0, opts.limit) : out;
  }
  const conds: SQL[] = [eq(properties.status, "published")];
  if (opts.categoria) conds.push(eq(properties.categoria, opts.categoria));
  if (opts.tipo) conds.push(eq(properties.tipo, opts.tipo));
  if (opts.estado) conds.push(eq(properties.estado, opts.estado));
  if (opts.destacado !== undefined) conds.push(eq(properties.destacado, opts.destacado));

  const q = db.select().from(properties).where(and(...conds)).orderBy(...DEFAULT_ORDER);
  const rows = opts.limit ? await q.limit(opts.limit) : await q;
  // Los listados llegan al navegador: la dirección solo viaja si la ficha la muestra exacta.
  return (await assemble(rows)).map((p) => (effectiveMapMode(p) === "exacto" ? p : { ...p, mapUrl: undefined }));
}

export async function getAllProperties(): Promise<Property[]> {
  if (DEMO_MODE) return demoProperties;
  const rows = await db.select().from(properties).orderBy(...DEFAULT_ORDER);
  return assemble(rows);
}

export async function getFeaturedProperties(limit = 12): Promise<Property[]> {
  return getProperties({ destacado: true, limit });
}

export async function getPropertyBySlug(slug: string): Promise<Property | null> {
  if (DEMO_MODE) return demoProperties.find((p) => p.slug === slug) ?? null;
  const rows = await db
    .select()
    .from(properties)
    .where(and(eq(properties.slug, slug), eq(properties.status, "published")))
    .limit(1);
  if (rows.length === 0) return null;
  const [prop] = await assemble(rows);
  return prop ?? null;
}

export async function getPropertySlugs(): Promise<string[]> {
  if (DEMO_MODE) return demoProperties.map((p) => p.slug);
  const rows = await db
    .select({ slug: properties.slug })
    .from(properties)
    .where(eq(properties.status, "published"));
  return rows.map((r) => r.slug);
}

/** Conteo publicado por categoría, para pestañas y chips. */
export async function getCategoriaCounts(): Promise<Record<string, number>> {
  if (DEMO_MODE) {
    const out: Record<string, number> = {};
    for (const p of demoProperties) out[p.categoria] = (out[p.categoria] ?? 0) + 1;
    return out;
  }
  const rows = await db
    .select({ categoria: properties.categoria, total: sql<number>`count(*)::int` })
    .from(properties)
    .where(eq(properties.status, "published"))
    .groupBy(properties.categoria);
  return Object.fromEntries(rows.map((r) => [r.categoria, r.total]));
}

async function getById(id: string): Promise<Property | null> {
  if (DEMO_MODE) return demoProperties.find((p) => p.id === id) ?? null;
  const rows = await db.select().from(properties).where(eq(properties.id, id)).limit(1);
  if (rows.length === 0) return null;
  const [prop] = await assemble(rows);
  return prop ?? null;
}

// ---------- mutaciones ----------

async function uniquePropertySlug(base: string, ignoreId?: string): Promise<string> {
  const slugBase = base || "propiedad";
  const rows = await db.select({ id: properties.id, slug: properties.slug }).from(properties);
  const taken = new Set(rows.filter((r) => r.id !== ignoreId).map((r) => r.slug));
  if (!taken.has(slugBase)) return slugBase;
  let i = 1;
  while (taken.has(`${slugBase}-${i}`)) i++;
  return `${slugBase}-${i}`;
}

export async function createProperty(data: PropertyDraft): Promise<Property> {
  assertDb();
  const id = crypto.randomUUID();
  const photos = photoValues(id, data.photos);
  const slug = await uniquePropertySlug(data.slug);
  if (photos.length) {
    await db.batch([
      db.insert(properties).values({ id, ...toValues(data), slug }),
      db.insert(propertyPhotos).values(photos),
    ]);
  } else {
    await db.insert(properties).values({ id, ...toValues(data), slug });
  }
  const created = await getById(id);
  if (!created) throw new Error(`createProperty: no se pudo leer la propiedad ${id}`);
  return created;
}

export async function updateProperty(id: string, data: PropertyDraft): Promise<Property | null> {
  assertDb();
  const photos = photoValues(id, data.photos);
  const slug = await uniquePropertySlug(data.slug, id);
  const upd = db
    .update(properties)
    .set({ ...toValues(data), slug, updatedAt: new Date() })
    .where(eq(properties.id, id));
  const del = db.delete(propertyPhotos).where(eq(propertyPhotos.propertyId, id));
  if (photos.length) {
    await db.batch([upd, del, db.insert(propertyPhotos).values(photos)]);
  } else {
    await db.batch([upd, del]);
  }
  return getById(id);
}

export async function deleteProperty(id: string): Promise<void> {
  assertDb();
  await db.delete(properties).where(eq(properties.id, id));
}

export async function setDestacado(id: string, value: boolean): Promise<void> {
  assertDb();
  await db.update(properties).set({ destacado: value, updatedAt: new Date() }).where(eq(properties.id, id));
}

// ---------- estados ----------

export type Estado = {
  slug: string;
  name: string;
  active: boolean;
  contador: number;
  image?: string;
  intro?: string;
  sort: number;
};

function rowToEstado(r: EstadoRow): Estado {
  return {
    slug: r.slug,
    name: r.name,
    active: r.active,
    contador: r.contador,
    image: u(r.image),
    intro: u(r.intro),
    sort: r.sort,
  };
}

/** Los 32 estados (los que no tengan fila salen inactivos con contador 0). */
export async function getEstados(): Promise<Estado[]> {
  if (DEMO_MODE) return demoEstados;
  let rows: EstadoRow[] = [];
  try {
    rows = await db.select().from(estados);
  } catch {
    rows = [];
  }
  const map = new Map(rows.map((r) => [r.slug, rowToEstado(r)]));
  return STATES.map(
    (s, i) => map.get(s.slug) ?? { slug: s.slug, name: s.name, active: false, contador: 0, sort: i }
  ).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));
}

export async function getActiveEstados(): Promise<Estado[]> {
  return (await getEstados()).filter((e) => e.active);
}

export async function getEstado(slug: string): Promise<Estado | null> {
  return (await getEstados()).find((e) => e.slug === slug) ?? null;
}

export async function saveEstado(e: Estado): Promise<void> {
  assertDb();
  await db
    .insert(estados)
    .values({ ...e, image: e.image ?? null, intro: e.intro ?? null, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: estados.slug,
      set: {
        active: e.active,
        contador: e.contador,
        image: e.image ?? null,
        intro: e.intro ?? null,
        sort: e.sort,
        updatedAt: new Date(),
      },
    });
}

/** Conteo publicado categoria → estado → n (Finder y filtros). */
export async function getCategoriaEstadoCounts(): Promise<Record<string, Record<string, number>>> {
  if (DEMO_MODE) {
    const out: Record<string, Record<string, number>> = {};
    for (const p of demoProperties) {
      const m = (out[p.categoria] ??= {});
      m[p.estado] = (m[p.estado] ?? 0) + 1;
    }
    return out;
  }
  const rows = await db
    .select({ categoria: properties.categoria, estado: properties.estado, total: sql<number>`count(*)::int` })
    .from(properties)
    .where(eq(properties.status, "published"))
    .groupBy(properties.categoria, properties.estado);
  const out: Record<string, Record<string, number>> = {};
  for (const r of rows) {
    (out[r.categoria] ??= {})[r.estado] = r.total;
  }
  return out;
}

/** Usuarios activos del CRM que pueden ser asesores de una propiedad (el desarrollador no participa en ventas). */
export async function getAdvisorOptions(): Promise<{ id: string; name: string; phone?: string }[]> {
  if (DEMO_MODE) return [];
  const rows = await db
    .select({ id: users.id, name: users.name, phone: users.phone, role: users.role })
    .from(users)
    .where(and(eq(users.active, true), eq(users.isDeveloper, false)))
    .orderBy(asc(users.name));
  return rows.filter((r) => r.role !== "viewer").map((r) => ({ id: r.id, name: r.name, phone: r.phone ?? undefined }));
}
