import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { getCrmConfig } from "@/lib/crm-config";
import { PageHeader } from "@/components/crm/PageShell";
import { MenuForm } from "@/components/crm/MenuForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orden del menú · Admin Mizar", robots: { index: false, follow: false } };

export default async function MenuCrm() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canManageUsers(me.role)) redirect("/admin/leads");
  const cfg = await getCrmConfig();

  return (
    <main className="container-v py-6">
      <PageHeader
        title="Orden del menú"
        description="Define el orden de las secciones y oculta las que no se utilicen. El cambio aplica para todo el equipo; ocultar una sección no elimina su información."
      />
      <MenuForm inicial={cfg.menu} tareaAuto={cfg.tareaAuto.activa} />
    </main>
  );
}
