"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle, ChevronRight } from "lucide-react";
import Logo from "@/components/Logo";
import { openChat } from "@/lib/ui-events";

// Pestañas acordadas con el cliente (lámina "Pestañas"): cesiones al final.
export const NAV: { label: string; href: string; full?: string }[] = [
  { label: "Inicio", href: "/" },
  // "Propiedades" concentra todo el inventario con buscador; las demás son una sola categoría cada una.
  { label: "Propiedades", href: "/propiedades" },
  { label: "TOP", href: "/top", full: "Propiedades TOP" },
  { label: "Entregas inmediatas", href: "/entregas-inmediatas" },
  { label: "Desarrollos", href: "/desarrollos" },
  { label: "Terrenos", href: "/terrenos" },
  { label: "Cesiones", href: "/cesiones" },
  { label: "Contacto", href: "/contacto" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Navbar({ dark = false }: { dark?: boolean }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cierra el menú móvil al navegar (estado derivado, sin effect).
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Sobre un hero oscuro el header arranca transparente y se vuelve blanco al hacer scroll.
  const solid = scrolled || !dark;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[90] transition-colors duration-300 ${
        solid ? "border-b border-line/70 bg-white/95 backdrop-blur" : "bg-transparent"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
        <Link href="/" aria-label="Mizar Credit, ir al inicio" className="shrink-0">
          <Logo dark={!solid} />
        </Link>

        <nav className="hidden items-center gap-1 xl:flex" aria-label="Principal">
          {NAV.slice(1).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3 py-2 text-[0.86rem] font-medium transition-colors ${
                  solid
                    ? active
                      ? "bg-brand-light text-navy"
                      : "text-ink hover:bg-surface hover:text-navy"
                    : active
                      ? "bg-white/15 text-white"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openChat()}
            className="btn-accent hidden !px-4 !py-2.5 text-[0.86rem] sm:inline-flex"
          >
            <MessageCircle className="h-4 w-4" />
            Hablar con un asesor
          </button>
          <button
            type="button"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full xl:hidden ${
              solid ? "text-navy hover:bg-surface" : "text-white hover:bg-white/10"
            }`}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 top-16 z-[95] overflow-y-auto bg-white xl:hidden">
          <nav className="container-x flex flex-col py-4" aria-label="Móvil">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between border-b border-line py-4 text-[1.05rem] font-semibold ${
                  isActive(pathname, item.href) ? "text-accent" : "text-navy"
                }`}
              >
                {item.full ?? item.label}
                <ChevronRight className="h-5 w-5 text-ink/50" />
              </Link>
            ))}
            <Link href="/calculadora" className="flex items-center justify-between border-b border-line py-4 text-[1.05rem] font-semibold text-navy">
              Calculadora de mensualidades
              <ChevronRight className="h-5 w-5 text-ink/50" />
            </Link>
            <Link href="/estados" className="flex items-center justify-between border-b border-line py-4 text-[1.05rem] font-semibold text-navy">
              Propiedades por estado
              <ChevronRight className="h-5 w-5 text-ink/50" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                openChat();
              }}
              className="btn-accent mt-6 w-full !py-4"
            >
              <MessageCircle className="h-5 w-5" />
              Hablar con un asesor
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
