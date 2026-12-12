import Link from "next/link";
import { ArrowRight, MoveLeft } from "lucide-react";
import Logo from "@/components/Logo";
import Reveal from "@/components/Reveal";

const quickLinks = [
  { label: "Propiedades TOP", href: "/top" },
  { label: "Los Venados", href: "/desarrollos" },
  { label: "Entregas inmediatas", href: "/entregas-inmediatas" },
  { label: "Contacto", href: "/contacto" },
];

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-mizar-gradient text-white">
      {/* Glow de marca y retícula sutil para dar profundidad al fondo oscuro */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-brand/25 blur-[120px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />

      <header className="relative z-10">
        <div className="container-v py-6">
          <Link href="/" aria-label="Mizar, ir al inicio">
            <Logo dark />
          </Link>
        </div>
      </header>

      <div className="container-v relative z-10 flex flex-1 flex-col justify-center py-16">
        <Reveal immediate variant="blur" className="max-w-2xl">
          <span className="eyebrow text-brand-light/80">Error 404</span>
          <p
            className="mt-5 font-bold leading-[0.85] tracking-tight text-white"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(5.5rem, 22vw, 13rem)",
            }}
          >
            404
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Página no encontrada
          </h1>
          <p className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-white/65">
            La dirección que buscas cambió o ya no existe. Revisa el enlace o
            vuelve al catálogo de terrenos y propiedades.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-[0.95rem] font-semibold text-white transition-colors hover:bg-brand-dark"
            >
              <MoveLeft className="h-4 w-4" /> Volver al inicio
            </Link>
            <Link
              href="/propiedades"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-5 py-3 text-[0.95rem] font-semibold text-white transition-colors hover:bg-white/10"
            >
              Ver propiedades <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Reveal>

        <Reveal immediate variant="up" delay={0.15} className="mt-14">
          <div className="border-t border-white/10 pt-6">
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-white/40">
              Secciones
            </p>
            <nav className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
              {quickLinks.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="text-[0.95rem] text-white/70 transition-colors hover:text-white"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>
        </Reveal>
      </div>
    </main>
  );
}
