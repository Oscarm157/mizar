import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { PageHeader } from "@/components/crm/PageShell";
import { CorreosPrueba } from "@/components/crm/CorreosPrueba";
import { MUESTRAS } from "@/lib/emails-muestra";

export const dynamic = "force-dynamic";
export const metadata = { title: "Correos · Admin Mizar", robots: { index: false, follow: false } };

export default async function Correos() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!me.isDeveloper) redirect("/admin/leads");

  return (
    <main className="container-v py-6">
      <PageHeader
        title="Correos"
        description="Así se ven los correos que manda el CRM. La prueba usa datos inventados y solo le llega a tu cuenta; no crea leads ni avisa a ventas."
      />
      <CorreosPrueba
        destino={me.email}
        correos={MUESTRAS.map(({ correo, ...m }) => ({ ...m, subject: correo.subject, html: correo.html }))}
      />
    </main>
  );
}
