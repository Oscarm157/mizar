// Atribución de primer toque (client-only). Se guarda la primera vez que el
// visitante llega con UTM o con ?lona=XX (QR de una lona) y viaja con cada lead,
// aunque el formulario o el chat se llenen días después.
//
// QR de lonas: https://mizar.mx/?lona=07  -> utm_source=lona, utm_campaign=lona-07
// Anuncios:    https://mizar.mx/desarrollos?utm_source=meta&utm_campaign=venados-dic

const KEY = "mizar_attr";

export type Attribution = {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landing?: string;
  at?: string;
};

export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const lona = params.get("lona");
    // Sin UTM, el identificador que agrega cada red al clic basta para saber de dónde llegó.
    const src =
      params.get("utm_source") ??
      (params.has("fbclid") ? "facebook" : params.has("ttclid") ? "tiktok" : params.has("gclid") ? "google" : null);
    if (!src && !lona) {
      // Sin parámetros: solo se registra el landing si no había nada.
      if (!localStorage.getItem(KEY)) {
        const ref = document.referrer ? new URL(document.referrer).hostname : "";
        const fromSearch = /google\.|bing\.|duckduckgo\./.test(ref);
        const attr: Attribution = {
          utmSource: fromSearch ? "organico" : ref && !ref.includes(location.hostname) && !ref.includes("vercel") ? ref : "directo",
          landing: location.pathname,
          at: new Date().toISOString(),
        };
        localStorage.setItem(KEY, JSON.stringify(attr));
      }
      return;
    }
    const attr: Attribution = lona
      ? { utmSource: "lona", utmMedium: "qr", utmCampaign: `lona-${lona.slice(0, 20)}` }
      : {
          utmSource: src!.slice(0, 60),
          utmMedium: params.get("utm_medium")?.slice(0, 60) ?? undefined,
          utmCampaign: params.get("utm_campaign")?.slice(0, 60) ?? undefined,
        };
    attr.landing = location.pathname;
    attr.at = new Date().toISOString();
    // Una campaña pagada o una lona pisa a "directo/orgánico", pero no a otra campaña.
    const prev = readAttribution();
    if (!prev || prev.utmSource === "directo" || prev.utmSource === "organico") {
      localStorage.setItem(KEY, JSON.stringify(attr));
    }
  } catch {
    // localStorage bloqueado: se opera sin atribución.
  }
}

export function readAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}
