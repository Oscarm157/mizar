import Link from "next/link";
import { redirect } from "next/navigation";
import { KeyRound, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/crm-session";
import type { UserRole } from "@/lib/schema";
import Reveal from "@/components/Reveal";
import { PageHeader } from "@/components/crm/PageShell";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Perfil · Admin Mizar",
  robots: { index: false, follow: false },
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrador",
  agent: "Asesor",
  viewer: "Lector",
};

const ROLE_NOTE: Record<UserRole, string> = {
  admin: "Acceso total, incluida la gestión de usuarios.",
  agent: "Trabajas solo los leads que tienes asignados.",
  viewer: "Ves todos los leads en modo lectura, sin poder editar.",
};

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");
}

export default async function AdminPerfil() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  return (
    <main className="container-v py-10 sm:py-14">
      <PageHeader
        eyebrow="Cuenta"
        title="Tu perfil"
        description="Tus datos de acceso al panel y la opción para cambiar tu contraseña."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Reveal immediate delay={0.05}>
          <section className="rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-light text-[1.05rem] font-semibold text-brand">
                {initials(me.name)}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-display text-xl font-semibold tracking-tight text-navy">
                  {me.name}
                </h2>
                <p className="mt-0.5 truncate text-[0.88rem] text-ink">{me.email}</p>
              </div>
            </div>

            <div className="my-5 h-px bg-line" />

            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink">
                  Nombre
                </dt>
                <dd className="mt-1 text-[0.92rem] font-medium text-navy">{me.name}</dd>
              </div>
              <div>
                <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink">
                  Correo
                </dt>
                <dd className="mt-1 text-[0.92rem] font-medium text-navy">{me.email}</dd>
              </div>
            </dl>
          </section>
        </Reveal>

        <Reveal immediate delay={0.1}>
          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-white p-5">
              <p className="text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-ink">Rol</p>
              <p className="mt-2 inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-navy">
                <span className="size-1.5 rounded-full bg-brand" />
                {ROLE_LABELS[me.role]}
              </p>
              <p className="mt-2 text-[0.82rem] leading-relaxed text-ink">{ROLE_NOTE[me.role]}</p>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
                  <KeyRound className="size-4" strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="text-[0.9rem] font-semibold text-navy">Contraseña</p>
                  <p className="mt-0.5 text-[0.8rem] leading-relaxed text-ink">
                    Cámbiala cuando quieras desde tu cuenta.
                  </p>
                </div>
              </div>
              <Link
                href="/admin/cambiar-password"
                className="group mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white text-[0.9rem] font-semibold text-navy transition-colors hover:bg-surface"
              >
                Cambiar contraseña
                <ArrowRight className="size-4 text-brand transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </aside>
        </Reveal>
      </div>
    </main>
  );
}
