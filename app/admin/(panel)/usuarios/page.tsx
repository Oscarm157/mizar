import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { ShieldAlert } from "lucide-react";
import { db } from "@/lib/db";
import { users, type UserRole } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { canManageUsers } from "@/lib/crm-permissions";
import { fmtDate } from "@/lib/crm-format";
import Reveal from "@/components/Reveal";
import { AddUserModal } from "@/components/crm/AddUserModal";
import { UserRowActions } from "@/components/crm/EditUserModal";
import { PageHeader } from "@/components/crm/PageShell";
import { ConfigTabs } from "@/components/crm/ConfigTabs";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Usuarios · Admin Mizar",
  robots: { index: false, follow: false },
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  agent: "Asesor de ventas",
  viewer: "Lector",
};

const ROLE_CHIP: Record<UserRole, string> = {
  admin: "border border-brand/30 bg-brand-light text-brand",
  agent: "border border-line bg-surface text-ink",
  viewer: "border border-line bg-surface text-ink/70",
};

const AVATAR_COLOR: Record<UserRole, string> = {
  admin: "bg-brand text-white",
  agent: "bg-navy text-white",
  viewer: "bg-ink/15 text-ink",
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export default async function AdminUsuarios() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  if (!canManageUsers(me.role)) {
    return (
      <main className="container-v py-10 sm:py-14">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-light text-brand">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold text-navy">Sin permiso</p>
            <p className="mt-1 text-[0.9rem] text-ink">
              Solo un administrador puede gestionar usuarios y roles.
            </p>
          </div>
        </div>
      </main>
    );
  }

  const all = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      isDeveloper: users.isDeveloper,
      active: users.active,
      createdAt: users.createdAt,
      invitePending: users.inviteTokenHash,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  const activeCount = all.filter((u) => u.active).length;
  const adminCount = all.filter((u) => u.role === "admin").length;

  return (
    <main className="container-v py-10 sm:py-14">
      <ConfigTabs actual="usuarios" />
      <PageHeader
        eyebrow="Equipo"
        title="Usuarios"
        description={`${all.length} ${all.length === 1 ? "persona" : "personas"} · ${activeCount} activas · ${adminCount} ${adminCount === 1 ? "administrador" : "administradores"}`}
        actions={<AddUserModal />}
      />

      <Reveal className="mt-0" delay={0.05}>
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-line bg-surface/60">
                  {["Nombre", "Correo", "Rol", "Estado", "Alta", ""].map((h, i) => (
                    <th
                      key={i}
                      className="px-4 py-3 text-[0.8rem] font-semibold text-ink"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {all.map((u) => {
                  const role = u.role as UserRole;
                  const isSelf = u.id === me.id;
                  return (
                    <tr
                      key={u.id}
                      className="border-b border-line last:border-0 transition-colors hover:bg-surface/50"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[0.72rem] font-bold ${AVATAR_COLOR[role]}`}>
                            {initials(u.name)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <span className="text-[0.9rem] font-semibold text-navy">{u.name}</span>
                            {isSelf && (
                              <span className="rounded border border-line px-1 py-px text-[0.62rem] font-medium text-ink">
                                tú
                              </span>
                            )}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[0.86rem] text-ink">{u.email}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[0.75rem] font-medium ${ROLE_CHIP[role]}`}
                        >
                          {u.isDeveloper ? "Desarrollador" : ROLE_LABELS[role]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[0.8rem] ${
                            u.active ? "text-ink" : "text-ink/60"
                          }`}
                        >
                          <span
                            className={`size-1.5 rounded-full ${u.active ? "bg-brand" : "bg-ink/30"}`}
                          />
                          {!u.active ? "Inactivo" : u.invitePending ? "Invitación pendiente" : "Activo"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[0.8rem] tabular-nums text-ink/70">
                        {fmtDate(u.createdAt)}
                      </td>
                      <td className="px-4 py-3 pr-4">
                        {u.isDeveloper && !me.isDeveloper ? null : (
                        <UserRowActions
                          user={{ id: u.id, name: u.name, email: u.email, role, phone: u.phone }}
                          active={u.active}
                          isSelf={isSelf}
                        />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>
    </main>
  );
}
