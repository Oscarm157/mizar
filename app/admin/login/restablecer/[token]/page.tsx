import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import AccesoCard from "@/components/admin/AccesoCard";
import PasswordRequirements from "@/components/admin/PasswordRequirements";
import { findReset } from "@/lib/crm-reset";
import { resetPassword } from "../../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Nueva contraseña · Panel Mizar",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Restablecer({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { token } = await params;
  const { error } = await searchParams;
  const u = await findReset(token);

  if (!u) {
    return (
      <AccesoCard icon={KeyRound} title="Este enlace ya no es válido" text="El enlace venció o ya fue utilizado. Solicita uno nuevo y ábrelo desde el correo más reciente.">
        <Link href="/admin/login/recuperar" className="btn-primary h-11 w-full justify-center">
          Solicitar otro enlace
        </Link>
        <Link href="/admin/login" className="mt-2 flex h-11 items-center justify-center text-[0.92rem] font-semibold text-navy underline underline-offset-4">
          Volver al inicio de sesión
        </Link>
      </AccesoCard>
    );
  }

  return (
    <AccesoCard icon={KeyRound} title="Crea tu contraseña nueva" text={
        <>
          <span className="mb-1 block font-semibold text-navy">{u.email}</span>
          Al guardarla se cierra la sesión en tus demás dispositivos.
        </>
      }>
      <form action={resetPassword.bind(null, token)} className="rounded-2xl border-2 border-line bg-white p-6 shadow-card-sm sm:p-7">
        <PasswordRequirements submitLabel="Guardar e iniciar sesión" temporal={false} email={u.email} />
        {error && (
          <p role="alert" className="mt-2.5 text-[0.88rem] text-red-700">
            No se guardó. Revisa que tenga al menos 8 caracteres; si acabas de intentarlo varias veces, espera unos minutos.
          </p>
        )}
      </form>
    </AccesoCard>
  );
}
