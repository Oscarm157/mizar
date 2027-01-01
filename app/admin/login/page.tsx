import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import Logo from "@/components/Logo";
import Reveal from "@/components/Reveal";
import BotonEnviar from "@/components/admin/BotonEnviar";
import { labelClass, inputClass } from "@/components/admin/fieldStyles";
import { login } from "../actions";

export const metadata: Metadata = {
  title: "Acceso · Panel Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-2">
      {/* Panel visual: momento dark cinematográfico. Oculto en móvil. */}
      <aside className="relative hidden overflow-hidden bg-ink-900 lg:flex lg:flex-col">
        <Image
          src="/img/marca/casa-ejemplo.webp"
          alt="Casa del catálogo de Mizar."
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 0px"
          className="object-cover object-center"
        />

        {/* Scrims: oscurecen abajo e izquierda para legibilidad del texto. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/65 to-ink-900/25"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-r from-ink-900/85 via-ink-900/30 to-transparent"
        />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-14">
          <Reveal immediate variant="up">
            <Logo dark />
          </Reveal>

          <div className="max-w-md">
            <Reveal immediate variant="up" delay={0.1}>
              <p className="text-[0.8rem] font-semibold text-white/60">
                Acceso restringido
              </p>
            </Reveal>
            <Reveal immediate variant="up" delay={0.18}>
              <h2 className="mt-4 font-display text-[2.1rem] font-semibold leading-[1.12] tracking-tight text-white">
                Aquí se administran las propiedades, leads y contenido de
                Mizar.
              </h2>
            </Reveal>
            <Reveal immediate variant="up" delay={0.26}>
              <p className="mt-5 flex items-center gap-2.5 text-[0.85rem] text-white/55">
                <span className="h-px w-7 bg-white/30" />
                Gestión de propiedades y prospectos.
              </p>
            </Reveal>
          </div>
        </div>
      </aside>

      {/* Panel del formulario. */}
      <main className="relative flex flex-col bg-white px-6 py-8 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between">
          {/* Logo visible solo en móvil; en desktop ya vive en el panel visual. */}
          <span className="lg:hidden">
            <Logo />
          </span>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-ink transition-colors hover:text-navy"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Volver al sitio
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <Reveal immediate variant="up" className="w-full max-w-[400px]">
            <div className="mb-8">
              <h1 className="font-display text-[2rem] font-semibold tracking-tight text-navy">
                Acceso al panel
              </h1>
              <p className="mt-2 text-[0.92rem] text-ink">
                Ingresa con tu cuenta del equipo de Mizar.
              </p>
            </div>

            <form action={login} className="space-y-4">
              <div>
                <label htmlFor="email" className={labelClass}>
                  Correo
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoFocus
                  autoComplete="username"
                  className={inputClass}
                  placeholder="Ej.: nombre@correo.com"
                />
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="password" className={labelClass}>
                    Contraseña
                  </label>
                  <Link
                    href="/admin/login/recuperar"
                    className="-my-2 py-2 text-[0.88rem] font-semibold text-navy underline underline-offset-4 hover:text-brand"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className={inputClass}
                  placeholder="Escribe tu contraseña"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.82rem] text-red-700"
                >
                  Correo o contraseña incorrectos.
                </p>
              )}

              <BotonEnviar ocupado="Entrando…" className="mt-1">
                Entrar
              </BotonEnviar>
            </form>

            <p className="mt-8 border-t border-line pt-5 text-[0.78rem] text-ink/70">
              Solo para el equipo de Mizar.
            </p>
          </Reveal>
        </div>
      </main>
    </div>
  );
}
