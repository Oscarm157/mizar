import { redirect } from "next/navigation";
import Cotizador from "@/components/crm/Cotizador";
import { getCurrentUser } from "@/lib/crm-session";
import { getPdfConfig } from "@/lib/cotizacion-pdf-db";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Cotizador · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminCotizador() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  return <Cotizador asesor={me.isDeveloper ? "" : me.name} pdf={await getPdfConfig()} esAdmin={me.role === "admin"} />;
}
