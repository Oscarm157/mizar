import { getContact } from "@/lib/site-contact";
import SiteOverlays from "./site/SiteOverlays";

export default async function WhatsAppFab() {
  const contact = await getContact();
  const wa = contact.wa();
  return (
    <>
      <SiteOverlays waHref={wa} telHref={contact.tel} />
    </>
  );
}
