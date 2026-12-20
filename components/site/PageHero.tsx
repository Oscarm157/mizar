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
  aside,
  compact = true,
}: {
  eyebrow?: ReactNode;
  /** Acciones a la derecha en escritorio (en lugar de debajo del texto). */
  aside?: ReactNode;
  /** Versión baja para páginas de catálogo: el buscador queda a la vista. */
  compact?: boolean;
  title: ReactNode;
  sub?: ReactNode;
  crumbs?: { href: string; label: string }[];
  children?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-mizar-gradient text-white">
      <div
        className={`container-x relative pt-[5.5rem] ${
          compact
            ? "pb-5 sm:pb-8 sm:pt-24 lg:flex lg:items-end lg:justify-between lg:gap-10 lg:pt-28"
            : "pb-7 sm:pb-12 sm:pt-28 lg:pt-32"
        }`}
      >
        <div className="min-w-0">
          {crumbs.length > 0 && (
            <nav
              aria-label="Migas"
              className="mb-3 flex flex-wrap items-center gap-1 text-[0.8rem] text-white/65"
            >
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
          <h1
            className={`max-w-3xl text-balance font-display font-bold leading-[1.1] tracking-tight ${
              compact
                ? "text-[1.7rem] sm:text-[2.3rem] lg:text-[2.6rem]"
                : "text-[1.85rem] sm:text-[2.8rem] lg:text-[3.2rem]"
            }`}
          >
            {title}
          </h1>
          {sub && (
            <p className="mt-2 line-clamp-2 max-w-2xl text-[0.95rem] leading-snug text-white/75 sm:line-clamp-none sm:text-[1.08rem] sm:leading-relaxed">
              {sub}
            </p>
          )}
          {children}
        </div>
        {aside && (
          <div className="hidden shrink-0 sm:mt-5 sm:flex lg:mt-0">{aside}</div>
        )}
      </div>
    </section>
  );
}
