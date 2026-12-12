import { getContact } from "@/lib/site-contact";
import WhatsAppFabClient from "./WhatsAppFabClient";
import SiteOverlays from "./site/SiteOverlays";

export default async function WhatsAppFab() {
  const contact = await getContact();
  const wa = contact.wa();
  return (
    <>
      <WhatsAppFabClient href={wa} />
      <SiteOverlays waHref={wa} telHref={contact.tel} />
    </>
  );
}
