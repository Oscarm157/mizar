// Overlay server-only del contacto editable sobre los valores por defecto.
import { contentMany } from "./content";
import { CONTACT, telHref, waLink } from "./contact";

export async function getContact() {
  const c = await contentMany({
    "contact.phoneDisplay": CONTACT.phoneDisplay,
    "contact.whatsapp": CONTACT.whatsapp,
    "contact.email": CONTACT.email,
    "contact.address": CONTACT.address,
  });
  const whatsapp = c["contact.whatsapp"];
  return {
    ...CONTACT,
    phoneDisplay: c["contact.phoneDisplay"],
    whatsapp,
    email: c["contact.email"],
    address: c["contact.address"],
    tel: telHref(c["contact.phoneDisplay"]),
    wa: (msg?: string) => waLink(msg, whatsapp),
  };
}

export type SiteContact = Awaited<ReturnType<typeof getContact>>;
