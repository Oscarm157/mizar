import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { getCrmConfig } from "@/lib/crm-config";
import { PageHeader } from "@/components/crm/PageShell";
import { CorreosPrueba } from "@/components/crm/CorreosPrueba";
import { MUESTRAS } from "@/lib/emails-muestra";

export const dynamic = "force-dynamic";
export const metadata = { title: "Correos · Admin Mizar", robots: { index: false, follow: false } };

export default async function Correos({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canManageUsers(me.role)) redirect("/admin/leads");
  const [cfg, { ver }] = await Promise.all([getCrmConfig(), searchParams]);

  return (
    <main className="container-v py-6">
      <PageHeader
        title="Correos"
        description="Desactiva los avisos que no se utilicen o envía una prueba con datos ficticios."
      />
      <CorreosPrueba
        inicial={ver}
        destino={me.email}
        reglas={{ avisoLead: cfg.avisoLead, avisoVencidas: cfg.avisoVencidas }}
        correos={MUESTRAS.map(({ correo, ...m }) => ({ ...m, subject: correo.subject, html: correo.html }))}
      />
    </main>
  );
}
