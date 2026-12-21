// "Canal" de un lead: de dónde llegó en términos de marketing (lo que el equipo
// de Mizar quiere ver: TikTok, Meta, Google, lonas con QR, manual...). Se
// deriva de las UTMs de primer toque que viajan con cada lead (lib/attribution)
// y, en leads capturados a mano, de lo que eligió el asesor.

export type CanalInput = {
  source: string;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
};

/** Opciones para capturar un lead a mano ("¿cómo llegó?"). */
export const CANALES_MANUALES = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "llamada", label: "Llamada" },
  { value: "tiktok", label: "TikTok" },
  { value: "meta", label: "Meta (Facebook / Instagram)" },
  { value: "lona", label: "Lona" },
  { value: "referido", label: "Referido" },
  { value: "oficina", label: "Visita a oficina" },
  { value: "otro", label: "Otro" },
] as const;

function lonaLabel(campaign?: string | null) {
  const n = (campaign ?? "").replace(/^lona-?/i, "").trim();
  return n ? `Lona ${n}` : "Lona";
}

export function canalOf(l: CanalInput): string {
  const s = (l.utmSource ?? "").toLowerCase();
  if (s.includes("tiktok")) return "TikTok";
  if (/(facebook|^fb|instagram|^ig$|meta)/.test(s)) return "Meta";
  if (s === "lona") return lonaLabel(l.utmCampaign);
  if (s.includes("google") && s !== "organico") return "Google Ads";
  if (s === "organico") return "Google orgánico";
  if (s === "whatsapp") return "WhatsApp";
  if (s === "llamada") return "Llamada";
  if (s === "referido") return "Referido";
  if (s === "oficina") return "Visita a oficina";
  if (l.source === "manual") return "Manual";
  // El hosting del propio sitio no es un canal: cuenta como visita directa.
  if (!s || s === "directo" || s.includes("vercel")) return "Directo";
  return s; // otro sitio que refirió (hostname)
}

const PAGINAS: Record<string, string> = {
  "/": "Inicio",
  "/top": "Propiedades TOP",
  "/terrenos": "Terrenos",
  "/entregas-inmediatas": "Entregas inmediatas",
  "/cesiones": "Cesiones de derechos",
  "/desarrollos": "Desarrollos",
  "/propiedades": "Inventario",
  "/calculadora": "Calculadora",
  "/contacto": "Contacto",
  "/estados": "Estados",
};

/** Nombre legible de la página del sitio donde se generó el lead ("/propiedades/los-venados" → "Ficha Los venados"). */
export function paginaNombre(path?: string | null): string {
  if (!path) return "";
  const p = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (PAGINAS[p]) return PAGINAS[p];
  const humano = (x: string) => {
    const t = decodeURIComponent(x).replace(/-/g, " ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const seg = p.split("/").filter(Boolean);
  if (seg[0] === "propiedades" && seg[1]) return `Ficha ${humano(seg[1])}`;
  if (seg[0] === "estados" && seg[1]) return `Estado ${humano(seg[1])}`;
  if (seg[0] === "calculadora") return "Calculadora";
  return humano(seg[seg.length - 1] ?? "Inicio");
}
