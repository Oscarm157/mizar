import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

// Encabezado compacto de páginas internas: fondo navy, migas y título.
// Corto a propósito para que en celular el inventario aparezca de inmediato.
export default function PageHero({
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
      <div className="container-x relative pb-7 pt-[5.5rem] sm:pb-12 sm:pt-28 lg:pt-32">
        {crumbs.length > 0 && (
          <nav aria-label="Migas" className="mb-3 flex flex-wrap items-center gap-1 text-[0.8rem] text-white/65">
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
        <h1 className="max-w-3xl text-balance font-display text-[1.85rem] font-bold leading-[1.1] tracking-tight sm:text-[2.8rem] lg:text-[3.2rem]">
          {title}
        </h1>
        {sub && <p className="mt-2.5 max-w-2xl text-[0.98rem] leading-relaxed text-white/75 sm:text-[1.08rem]">{sub}</p>}
        {children}
      </div>
    </section>
  );
}
