"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle, ChevronRight, ArrowUpRight } from "lucide-react";
import Logo from "@/components/Logo";
import { openChat, openWhatsApp } from "@/lib/ui-events";
import { waLink } from "@/lib/contact";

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
  // Blanco sólido siempre: mismo header en todas las páginas.
  void dark;
  const solid = true;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-[90] transition-colors duration-300 ${
        solid ? `border-b-2 border-line bg-white ${scrolled ? "shadow-[0_6px_20px_-12px_rgba(1,31,91,0.35)]" : ""}` : "border-b-2 border-transparent bg-transparent"
      }`}
    >
      <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[4.5rem]">
        <Link href="/" aria-label="Mizar Credit, ir al inicio" className="shrink-0">
          <Logo dark={!solid} />
        </Link>

        <nav className="hidden items-stretch gap-5 self-stretch xl:flex 2xl:gap-8" aria-label="Principal">
          {NAV.slice(1).map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center whitespace-nowrap text-[0.95rem] font-semibold transition-colors after:absolute after:inset-x-0 after:-bottom-[2px] after:h-[3px] after:rounded-full after:transition-colors ${
                  active ? "after:bg-accent" : "after:bg-transparent hover:after:bg-accent/40"
                } ${
                  solid
                    ? active
                      ? "text-navy"
                      : "text-navy/75 hover:text-navy"
                    : active
                      ? "text-white"
                      : "text-white/85 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={waLink()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.preventDefault();
              openWhatsApp();
            }}
            aria-label="Contactar por WhatsApp"
            className="hidden shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#17a34a] px-5 py-2.5 text-[0.95rem] font-bold text-white shadow-card-sm transition-colors hover:bg-[#138a3e] sm:inline-flex"
          >
            WhatsApp
            <ArrowUpRight className="h-[1.15rem] w-[1.15rem] shrink-0" strokeWidth={2.6} />
          </a>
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
              Chatear con la asesora Mariana
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
