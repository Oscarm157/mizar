import type { Property } from "@/components/propiedades/data";

// Qué mapa se muestra en la ficha. En cesiones nunca se publica la dirección
// exacta: el cliente podría ir directo a la propiedad y saltarse a Mizar.
export type MapMode = "exacto" | "zona" | "oculto";

export const RADIOS_KM = [1, 2, 3, 5] as const;
const RADIO_DEFAULT_M = 2000;

export type MapaFicha =
  | { mode: "oculto" }
  | { mode: "exacto"; query: string }
  /** `center` ya viene desplazado; la coordenada real nunca sale del servidor. */
  | { mode: "zona"; center?: { lat: number; lng: number }; radiusM: number; zoom: number; circlePx: number };

export const MAP_HEIGHT_PX = 340;

export function defaultMapMode(categoria: string): MapMode {
  // Cesiones: sin sección de ubicación salvo que se active desde el CRM.
  return categoria === "cesion" ? "oculto" : "exacto";
}

export function effectiveMapMode(p: Pick<Property, "categoria" | "mapMode">): MapMode {
  return p.mapMode ?? defaultMapMode(p.categoria);
}

export function parseCoords(text?: string | null): { lat: number; lng: number } | null {
  const m = text?.match(/(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  return { lat: Number(m[1]), lng: Number(m[2]) };
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Mueve el punto entre 20% y 55% del radio, en una dirección fija por propiedad:
 *  la casa queda dentro del círculo pero nunca en su centro. */
function desplazar(c: { lat: number; lng: number }, radiusM: number, seed: string) {
  const h = hash(seed);
  const ang = ((h % 3600) / 3600) * 2 * Math.PI;
  const dist = radiusM * (0.2 + (((h >>> 12) % 1000) / 1000) * 0.35);
  const dLat = (dist * Math.cos(ang)) / 111320;
  const dLng = (dist * Math.sin(ang)) / (111320 * Math.cos((c.lat * Math.PI) / 180));
  // 4 decimales (~11 m): suficiente para centrar el mapa sin precisión de más.
  return { lat: Number((c.lat + dLat).toFixed(4)), lng: Number((c.lng + dLng).toFixed(4)) };
}

export function mapaDeFicha(p: Property, place: string): MapaFicha {
  const mode = effectiveMapMode(p);
  if (mode === "oculto") return { mode };
  const coords = parseCoords(p.mapUrl);
  if (mode === "exacto") {
    return { mode, query: coords ? `${coords.lat},${coords.lng}` : p.mapUrl?.trim() || `${place}, México` };
  }
  const radiusM = p.mapRadiusM ?? RADIO_DEFAULT_M;
  if (!coords) return { mode, radiusM, zoom: 12, circlePx: 0 };
  const center = desplazar(coords, radiusM, p.slug);
  // El círculo ocupa cerca del 60% del alto del mapa.
  const mpp0 = 156543.03392 * Math.cos((center.lat * Math.PI) / 180);
  let zoom = 16;
  while (zoom > 9 && (2 * radiusM) / (mpp0 / 2 ** zoom) > MAP_HEIGHT_PX * 0.66) zoom--;
  const circlePx = Math.round((2 * radiusM) / (mpp0 / 2 ** zoom));
  return { mode, center, radiusM, zoom, circlePx };
}
