import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import Logo from "@/components/Logo";
import PasswordRequirements from "@/components/admin/PasswordRequirements";
import { getCurrentUser } from "@/lib/crm-session";
import { changePassword } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contraseña · Panel Mizar",
  robots: { index: false, follow: false },
};

export default async function CambiarPassword({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  const { error } = await searchParams;
  const forced = me.mustChangePassword;

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-surface px-5 py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[460px] w-[460px] -translate-x-1/2 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(36,86,230,0.16), rgba(36,86,230,0) 70%)",
        }}
      />

      <div className="relative w-full max-w-[384px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <Logo />
          <span className="mt-6 grid h-11 w-11 place-items-center rounded-xl bg-brand-light text-brand">
            <KeyRound className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <h1 className="mt-4 font-display text-[1.55rem] font-semibold tracking-tight text-navy">
            {forced ? "Define tu contraseña" : "Cambiar contraseña"}
          </h1>
          {forced && (
            <p className="mt-1.5 text-[0.9rem] text-ink">
              Primer inicio de sesión: elige una contraseña que solo tú conozcas.
            </p>
          )}
        </div>

        <form
          action={changePassword}
          className="rounded-2xl border border-line bg-white p-6 shadow-card-sm sm:p-7"
        >
          <PasswordRequirements
            submitLabel={forced ? "Guardar y continuar" : "Actualizar contraseña"}
          />
          {error === "same" && (
            <p className="mt-2.5 text-[0.82rem] text-red-700">
              La nueva contraseña no puede ser igual a la actual.
            </p>
          )}
          {error && error !== "same" && (
            <p className="mt-2.5 text-[0.82rem] text-red-700">
              La contraseña debe tener al menos 8 caracteres.
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
