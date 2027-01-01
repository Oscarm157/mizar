import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import AccesoCard from "@/components/admin/AccesoCard";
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
    <AccesoCard
      icon={KeyRound}
      title={inv ? `Hola, ${inv.name.split(" ")[0]}` : "Este enlace ya no es válido"}
      text={
        inv
          ? `Define la contraseña de tu cuenta (${inv.email}) para acceder al panel de Mizar.`
          : "La invitación venció o ya fue utilizada. Si tienes una cuenta, recupera tu contraseña; de lo contrario, solicita un enlace nuevo a la persona que te invitó."
      }
    >
      {inv ? (
        <form action={acceptInvite.bind(null, token)} className="rounded-2xl border-2 border-line bg-white p-6 shadow-card-sm sm:p-7">
          <PasswordRequirements submitLabel="Crear contraseña e iniciar sesión" temporal={false} email={inv.email} />
          {error && <p role="alert" className="mt-2.5 text-[0.88rem] text-red-700">La contraseña debe tener al menos 8 caracteres.</p>}
        </form>
      ) : (
        <>
          <Link href="/admin/login" className="btn-primary h-11 w-full justify-center">
            Ir al inicio de sesión
          </Link>
          <Link href="/admin/login/recuperar" className="mt-2 flex h-11 items-center justify-center text-[0.92rem] font-semibold text-navy underline underline-offset-4">
            Olvidé mi contraseña
          </Link>
        </>
      )}
    </AccesoCard>
  );
}
