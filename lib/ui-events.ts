// Eventos de ventana para abrir los overlays globales (chat y formulario) desde
// cualquier botón del sitio, sin pasar estado por props.
export type LeadContext = {
  title?: string;
  interes?: string;
  propiedad?: string;
  propertyId?: string;
  mensaje?: string;
  /** Perfil ya conocido (p. ej. "Broker" o "Dueño de terreno"). */
  perfil?: string;
  /** Enlace que se ofrece al enviar (p. ej. la corrida en PDF). */
  descarga?: { href: string; label: string };
};

declare global {
  interface Window {
    __mizarChatPending?: { prompt?: string };
  }
}

export function openChat(prompt?: string) {
  // Si el widget aún no carga (se importa diferido), queda pendiente y lo abre al montar.
  window.__mizarChatPending = { prompt };
  window.dispatchEvent(new CustomEvent("mizar:chat", { detail: { prompt } }));
}

export function openLead(ctx: LeadContext = {}) {
  window.dispatchEvent(new CustomEvent("mizar:lead", { detail: ctx }));
}

/** Abre WhatsApp con el número vigente (lo conoce SiteOverlays, que lo lee del admin). */
export function openWhatsApp() {
  window.dispatchEvent(new CustomEvent("mizar:whatsapp"));
}
