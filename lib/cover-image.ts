// Foto de portada con respaldo: si la propiedad aún no tiene fotos (marcador),
// se usa la foto del estado y se marca como imagen de la zona, para no mostrar
// un recuadro vacío en la primera pantalla.
import type { Property } from "@/components/propiedades/data";

// Estados con foto en public/img/estados/<slug>.webp
const ESTADOS_CON_FOTO = new Set([
  "aguascalientes", "baja-california", "campeche", "chihuahua", "coahuila", "estado-de-mexico",
  "guanajuato", "hidalgo", "jalisco", "michoacan", "nayarit", "queretaro", "quintana-roo",
  "san-luis-potosi", "sinaloa", "sonora", "veracruz", "yucatan", "zacatecas",
]);

export function isPlaceholder(src: string | undefined): boolean {
  return !src || src.includes("/placeholder-");
}

export function coverImage(p: Pick<Property, "image" | "estado">): { src: string; zona: boolean } {
  if (!isPlaceholder(p.image)) return { src: p.image, zona: false };
  if (ESTADOS_CON_FOTO.has(p.estado)) return { src: `/img/estados/${p.estado}.webp`, zona: true };
  return { src: p.image, zona: false };
}
