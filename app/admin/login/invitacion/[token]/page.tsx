import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import Logo from "@/components/Logo";
import PasswordRequirements from "@/components/admin/PasswordRequirements";
import { acceptInvite, findInvite } from "../../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Invitación · Panel Mizar",
  robots: { index: false, follow: false },
};

export default async function Invitacion({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const inv = await findInvite(token);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-surface px-5 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <Logo />
          <span className="mt-6 grid h-11 w-11 place-items-center rounded-xl bg-brand-light text-brand">
            <KeyRound className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <h1 className="mt-4 font-display text-[1.55rem] font-semibold tracking-tight text-navy">
            {inv ? `Hola, ${inv.name.split(" ")[0]}` : "Este enlace ya no es válido"}
          </h1>
          <p className="mt-1.5 text-[0.92rem] leading-relaxed text-ink">
            {inv
              ? `Define la contraseña de tu cuenta (${inv.email}) para entrar al panel de Mizar.`
              : "La invitación venció o ya se usó. Pide un enlace nuevo a quien te invitó."}
          </p>
        </div>
        {inv ? (
          <form action={acceptInvite.bind(null, token)} className="rounded-2xl border-2 border-line bg-white p-6 shadow-card-sm sm:p-7">
            <PasswordRequirements submitLabel="Crear mi contraseña y entrar" />
            {error && <p className="mt-2.5 text-[0.82rem] text-red-700">La contraseña debe tener al menos 8 caracteres.</p>}
          </form>
        ) : (
          <Link href="/admin/login" className="btn-secondary h-11 w-full justify-center">
            Ir al inicio de sesión
          </Link>
        )}
      </div>
    </div>
  );
}
