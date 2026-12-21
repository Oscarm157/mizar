import { redirect } from "next/navigation";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { getCrmConfig } from "@/lib/crm-config";
import { PageHeader } from "@/components/crm/PageShell";
import { ConfigTabs } from "@/components/crm/ConfigTabs";
import { ConfigForm } from "@/components/crm/ConfigForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuración · Admin Mizar", robots: { index: false, follow: false } };

export default async function Configuracion() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canManageUsers(me.role)) redirect("/admin/leads");

  const [cfg, equipo] = await Promise.all([
    getCrmConfig(),
    db
      .select({ id: users.id, name: users.name, role: users.role, isDeveloper: users.isDeveloper })
      .from(users)
      .where(and(eq(users.active, true), inArray(users.role, ["admin", "agent"])))
      .orderBy(asc(users.name)),
  ]);

  return (
    <main className="container-v py-10 sm:py-14">
      <ConfigTabs actual="reglas" />
      <PageHeader
        title="Configuración"
        description="Reglas para que los leads se atiendan sin que alguien tenga que repartirlos a mano. Aplican a los leads que llegan del sitio: formularios y el chat de Mariana."
      />
      <ConfigForm
        inicial={cfg}
        equipo={equipo.map((u) => ({
          id: u.id,
          name: u.name,
          rol: u.isDeveloper ? "Desarrollador" : u.role === "admin" ? "Administrador" : "Asesor de ventas",
        }))}
      />
    </main>
  );
}
