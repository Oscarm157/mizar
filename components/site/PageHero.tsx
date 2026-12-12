import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LogoMark } from "@/components/Logo";

// Encabezado compacto de páginas internas: degradado Mizar, migas y título.
// Corto a propósito para que en celular el inventario aparezca de inmediato.
export default function PageHero({
  eyebrow,
  title,
  sub,
  crumbs = [],
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  crumbs?: { href: string; label: string }[];
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-mizar-gradient text-white">
      <LogoMark className="pointer-events-none absolute -right-20 -top-16 h-80 w-80 text-white/[0.05] sm:h-[26rem] sm:w-[26rem]" />
      <div className="container-x relative pb-8 pt-24 sm:pb-12 sm:pt-28 lg:pt-32">
        {crumbs.length > 0 && (
          <nav aria-label="Migas" className="mb-4 flex flex-wrap items-center gap-1 text-[0.8rem] text-white/65">
            <Link href="/" className="hover:text-white">
              Inicio
            </Link>
            {crumbs.map((c) => (
              <span key={c.href} className="inline-flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5" />
                <Link href={c.href} className="hover:text-white">
                  {c.label}
                </Link>
              </span>
            ))}
          </nav>
        )}
        {eyebrow && (
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-lavender">{eyebrow}</p>
        )}
        <h1 className="mt-2 max-w-3xl text-balance font-display text-[2rem] font-bold leading-[1.08] tracking-tight sm:text-[2.8rem] lg:text-[3.2rem]">
          {title}
        </h1>
        {sub && <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-white/80 sm:text-[1.08rem]">{sub}</p>}
        {children}
      </div>
    </section>
  );
}
