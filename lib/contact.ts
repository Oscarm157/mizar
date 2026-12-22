// Datos de contacto de Mizar (fuente única, client-safe). Los editables viven en
// site_content y se superponen en lib/site-contact.ts.
// TODO(cliente): confirmar teléfono; el sitio viejo mostraba 665 142 04 21 pero
// el enlace marcaba 800 233 00 99.
export const CONTACT = {
  phoneDisplay: "665 142 04 21",
  // WhatsApp de ventas en 10 dígitos: el que el cliente publica en sus banners y videos actuales
  // (dic 2026). El enlace wa.link del sitio anterior apuntaba a otro número (561 942 8633).
  whatsapp: "6651420421",
  whatsappFallback: "https://wa.link/rwuixw",
  email: "ventas@mizar.mx",
  address: "Torela Corporativo, Blvd. Agua Caliente 9955, Piso 5, 22044 Tijuana, B.C.",
  hours: "Lunes a viernes de 9:00 a 18:00 h",
  offices: [
    {
      city: "Tijuana",
      address: "Torela Corporativo, Blvd. Agua Caliente 9955, Piso 5, 22044 Tijuana, B.C.",
      maps: "https://goo.gl/maps/GvPJ5KNiJ1GNAYDy6",
    },
    {
      city: "Aguascalientes",
      address: "Sierra del Humo 214, Bosques del Prado Sur, 20130 Aguascalientes, Ags.",
      maps: "https://maps.app.goo.gl/UDN6rMfxL9y9Wy8MA",
    },
  ],
  social: {
    facebook: "https://www.facebook.com/Mizarmx",
    instagram: "https://www.instagram.com/mizar_mx",
    tiktok: "https://www.tiktok.com/@mizarmx",
    linkedin: "https://www.linkedin.com/company/mizar-administradora-de-carteras",
  },
};

function digits(s: string) {
  return s.replace(/\D/g, "");
}

export function telHref(phoneDisplay = CONTACT.phoneDisplay) {
  const d = digits(phoneDisplay);
  return `tel:+52${d.slice(-10)}`;
}

/** WhatsApp con mensaje precargado cuando hay número; si no, el enlace corto. */
export function waLink(
  message = "Hola, me interesa recibir información de sus propiedades.",
  whatsapp = CONTACT.whatsapp,
) {
  const d = digits(whatsapp);
  if (d.length >= 10) {
    return `https://wa.me/52${d.slice(-10)}?text=${encodeURIComponent(message)}`;
  }
  return CONTACT.whatsappFallback;
}
