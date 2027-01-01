import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, MailCheck } from "lucide-react";
import AccesoCard from "@/components/admin/AccesoCard";
import BotonEnviar from "@/components/admin/BotonEnviar";
import { inputClass, labelClass } from "@/components/admin/fieldStyles";
import { RESET_MINUTES } from "@/lib/crm-reset";
import { requestPasswordReset } from "../../actions";

export const metadata: Metadata = {
  title: "Recuperar contraseña · Panel Mizar",
  robots: { index: false, follow: false },
};

export default async function Recuperar({ searchParams }: { searchParams: Promise<{ enviado?: string; error?: string }> }) {
  const { enviado, error } = await searchParams;

  if (enviado) {
    return (
      <AccesoCard
        icon={MailCheck}
        title="Revisa tu correo"
        text={`Si ese correo tiene una cuenta, te enviamos un enlace para crear una contraseña nueva. Vence en ${RESET_MINUTES} minutos.`}
      >
        <div className="rounded-2xl border-2 border-line bg-white p-6 text-[0.95rem] leading-relaxed text-ink">
          <p className="font-semibold text-navy">¿No recibiste el correo?</p>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>Busca en la carpeta de spam.</li>
            <li>Confirma que escribiste el correo con el que inicias sesión.</li>
            <li>Si aún no lo recibes, solicita a un administrador que restablezca tu contraseña.</li>
          </ul>
        </div>
        <Link href="/admin/login" className="btn-primary mt-4 h-11 w-full justify-center">
          Volver al inicio de sesión
        </Link>
        <Link href="/admin/login/recuperar" className="mt-2 flex h-11 items-center justify-center text-[0.92rem] font-semibold text-navy underline underline-offset-4">
          Probar con otro correo
        </Link>
      </AccesoCard>
    );
  }

  return (
    <AccesoCard icon={KeyRound} title="Recupera tu contraseña" text="Escribe el correo con el que inicias sesión. Recibirás un enlace para crear una contraseña nueva.">
      <form action={requestPasswordReset} className="rounded-2xl border-2 border-line bg-white p-6 shadow-card-sm sm:p-7">
        <label htmlFor="email" className={labelClass}>
          Correo
        </label>
        <input id="email" name="email" type="email" required autoFocus autoComplete="username" placeholder="Ej.: nombre@correo.com" className={inputClass} />
        {error && (
          <p role="alert" className="mt-2.5 text-[0.88rem] text-red-700">
            Escribe un correo válido.
          </p>
        )}
        <BotonEnviar ocupado="Enviando…" className="mt-5">
          Enviar enlace
        </BotonEnviar>
      </form>
      <Link href="/admin/login" className="mt-2 flex h-11 items-center justify-center text-[0.92rem] font-semibold text-navy underline underline-offset-4">
        Volver al inicio de sesión
      </Link>
    </AccesoCard>
  );
}
