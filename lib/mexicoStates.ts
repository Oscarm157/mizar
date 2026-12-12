// Los 32 estados de México con slug estable para URLs (/estados/[slug]) y para
// la columna `estado` de las propiedades.
export type MexicoState = { slug: string; name: string; short?: string };

export const STATES: MexicoState[] = [
  { slug: "aguascalientes", name: "Aguascalientes" },
  { slug: "baja-california", name: "Baja California" },
  { slug: "baja-california-sur", name: "Baja California Sur" },
  { slug: "campeche", name: "Campeche" },
  { slug: "chiapas", name: "Chiapas" },
  { slug: "chihuahua", name: "Chihuahua" },
  { slug: "ciudad-de-mexico", name: "Ciudad de México", short: "CDMX" },
  { slug: "coahuila", name: "Coahuila" },
  { slug: "colima", name: "Colima" },
  { slug: "durango", name: "Durango" },
  { slug: "estado-de-mexico", name: "Estado de México", short: "Edomex" },
  { slug: "guanajuato", name: "Guanajuato" },
  { slug: "guerrero", name: "Guerrero" },
  { slug: "hidalgo", name: "Hidalgo" },
  { slug: "jalisco", name: "Jalisco" },
  { slug: "michoacan", name: "Michoacán" },
  { slug: "morelos", name: "Morelos" },
  { slug: "nayarit", name: "Nayarit" },
  { slug: "nuevo-leon", name: "Nuevo León" },
  { slug: "oaxaca", name: "Oaxaca" },
  { slug: "puebla", name: "Puebla" },
  { slug: "queretaro", name: "Querétaro" },
  { slug: "quintana-roo", name: "Quintana Roo" },
  { slug: "san-luis-potosi", name: "San Luis Potosí" },
  { slug: "sinaloa", name: "Sinaloa" },
  { slug: "sonora", name: "Sonora" },
  { slug: "tabasco", name: "Tabasco" },
  { slug: "tamaulipas", name: "Tamaulipas" },
  { slug: "tlaxcala", name: "Tlaxcala" },
  { slug: "veracruz", name: "Veracruz" },
  { slug: "yucatan", name: "Yucatán" },
  { slug: "zacatecas", name: "Zacatecas" },
];

export const MEXICO_STATES: string[] = STATES.map((s) => s.name);

const bySlug = Object.fromEntries(STATES.map((s) => [s.slug, s]));

export function stateName(slug: string): string {
  return bySlug[slug]?.name ?? slug;
}

export function isStateSlug(slug: string): boolean {
  return slug in bySlug;
}
