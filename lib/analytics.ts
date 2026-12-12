// Mizar usa dos propiedades GA4 (G-80L5F63NDS y G-F61DJ584ER en el sitio
// anterior): se aceptan separadas por coma. La primera es la principal.
export const GA_IDS = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
export const GA_MEASUREMENT_ID = GA_IDS[0];
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;
export const FACEBOOK_PIXEL_ID = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;

// Eventos propios que Meta debe ver como eventos estándar (optimización de pauta).
const META_STANDARD: Record<string, string> = {
  generate_lead: "Lead",
  chat_lead: "Lead",
  calculadora_lead: "Lead",
  contact_whatsapp: "Contact",
};

export const CONSENT_STORAGE_KEY = "mizar_consent";

export type Consent = {
  essential: true;
  analytics: boolean;
  marketing: boolean;
};

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function readConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Consent>;
    return {
      essential: true,
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
    };
  } catch {
    return null;
  }
}

export function saveConsent(consent: Consent): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(consent));
}

export function hasAnalyticsConsent(): boolean {
  return readConsent()?.analytics ?? false;
}

export function hasMarketingConsent(): boolean {
  return readConsent()?.marketing ?? false;
}

export function trackEvent(name: string, params?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const consent = readConsent();

  // gtag/dataLayer existen aunque no haya consentimiento (Consent Mode v2 se
  // encarga de no guardar cookies); así GA modela conversiones.
  if (typeof window.gtag === "function") {
    window.gtag("event", name, params ?? {});
  }
  window.dataLayer?.push({ event: name, ...(params ?? {}) });
  if (consent?.marketing && typeof window.fbq === "function") {
    const std = META_STANDARD[name];
    if (std) window.fbq("track", std, params ?? {});
    else window.fbq("trackCustom", name, params ?? {});
  }
}
