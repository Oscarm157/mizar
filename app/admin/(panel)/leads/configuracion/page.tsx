import { redirect } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { getCrmConfig } from "@/lib/crm-config";
import { PageHeader } from "@/components/crm/PageShell";
import { ConfigForm } from "@/components/crm/ConfigForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración de leads · Admin Mizar", robots: { index: false, follow: false } };

export default async function ConfiguracionLeads() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canManageUsers(me.role)) redirect("/admin/leads");

  const [cfg, equipo] = await Promise.all([
    getCrmConfig(),
    db
      .select({ id: users.id, name: users.name, role: users.role })
      .from(users)
      .where(and(eq(users.active, true), eq(users.isDeveloper, false), inArray(users.role, ["admin", "agent"])))
      .orderBy(asc(users.name)),
  ]);

  return (
    <main className="container-v py-6">
      <PageHeader
        title="Configuración de leads"
        description="Quién atiende cada lead y qué hace el CRM solo cuando llega uno. Apaga lo que no usen; se puede volver a encender cuando quieran."
      />
      <ConfigForm
        inicial={cfg}
        equipo={equipo.map((u) => ({
          id: u.id,
          name: u.name,
          rol: u.role === "admin" ? "Administrador" : "Asesor de ventas",
        }))}
      />
    </main>
  );
}
