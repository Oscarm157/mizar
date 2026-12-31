import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { getAllProperties } from "@/lib/properties";
import { getTiposPropios } from "@/lib/tipos-propios";
import { PageHeader } from "@/components/crm/PageShell";
import { TiposPropiedad } from "@/components/crm/TiposPropiedad";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tipos de propiedad · Admin Mizar", robots: { index: false, follow: false } };

export default async function Tipos() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canManageUsers(me.role)) redirect("/admin/leads");
  const [tipos, props] = await Promise.all([getTiposPropios(), getAllProperties()]);
  const usos: Record<string, number> = {};
  for (const p of props) usos[p.tipo] = (usos[p.tipo] ?? 0) + 1;

  return (
    <main className="container-v py-6">
      <PageHeader title="Tipos de propiedad" description="Agrega los que necesites. Aparecen al capturar una propiedad, en la plantilla de Excel y, cuando haya una publicada, en el buscador del sitio." />
      <TiposPropiedad inicial={tipos} usos={usos} />
    </main>
  );
}
