import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { canViewDashboard, canManageBlog, canManageUsers } from "@/lib/crm-permissions";
import { getOverdueActivityCount } from "@/lib/crm-data";
import { getCrmConfig } from "@/lib/crm-config";
import { BLOG_ENABLED } from "@/lib/features";
import { logout } from "../actions";
import { AppSidebar } from "./AppSidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (me.mustChangePassword) redirect("/admin/cambiar-password");

  const [overdueCount, cfg, galletas] = await Promise.all([
    getOverdueActivityCount({ id: me.id, role: me.role }),
    getCrmConfig(),
    cookies(),
  ]);

  return (
    <div className="min-h-screen bg-canvas">
      <AppSidebar
        user={{ name: me.name, role: me.isDeveloper ? "developer" : me.role }}
        showDashboard={canViewDashboard(me.role)}
        showBlog={BLOG_ENABLED && canManageBlog(me.role)}
        showUsers={canManageUsers(me.role)}
        menu={cfg.menu}
        overdueCount={overdueCount}
        menuOculto={galletas.get("crm_menu")?.value === "oculto"}
        logoutAction={logout}
      />
      <div className="crm-main lg:pl-52">{children}</div>
    </div>
  );
}
