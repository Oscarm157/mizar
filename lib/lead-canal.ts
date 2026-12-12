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
  if (!s || s === "directo") return "Directo";
  return s; // otro sitio que refirió (hostname)
}
