"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle, ChevronRight, ChevronDown, ArrowUpRight } from "lucide-react";
import Logo from "@/components/Logo";
import { openChat, openWhatsApp } from "@/lib/ui-events";
import { waLink } from "@/lib/contact";

// Menú: el inventario completo vive en un submenú; Los Venados conserva su pestaña propia.
const INVENTARIO: { label: string; href: string; hint: string }[] = [
  { label: "Todo el inventario", href: "/propiedades", hint: "Todas las propiedades, con buscador" },
  { label: "Propiedades TOP", href: "/top", hint: "Lo mejor del inventario para invertir" },
  { label: "Entregas inmediatas", href: "/entregas-inmediatas", hint: "Casas listas para vivir o rentar" },
  { label: "Terrenos", href: "/terrenos", hint: "Lotes, terrenos y desarrollos" },
  { label: "Cesiones de derechos", href: "/cesiones", hint: "Remates hipotecarios, de contado" },
];
const VENADOS = { label: "Lotes Los Venados", href: "/propiedades/los-venados" };
const CONTACTO = { label: "Contacto", href: "/contacto" };

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

const tabClass = (active: boolean) =>
  `relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[0.95rem] font-semibold transition-colors after:absolute after:inset-x-0 after:-bottom-[2px] after:h-[3px] after:rounded-full after:transition-colors ${
    active ? "text-navy after:bg-accent" : "text-navy/75 after:bg-transparent hover:text-navy hover:after:bg-accent/40"
  }`;

export default function Navbar({ dark = false }: { dark?: boolean }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(false);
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
    setSub(false);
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
  const inVenados = pathname.startsWith(VENADOS.href);
  const inInventario = !inVenados && INVENTARIO.some((i) => isActive(pathname, i.href));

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

        <nav className="hidden items-stretch gap-8 self-stretch lg:flex 2xl:gap-10" aria-label="Principal">
          <div
            className="relative flex items-stretch"
            onMouseEnter={() => setSub(true)}
            onMouseLeave={() => setSub(false)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setSub(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSub(false);
            }}
          >
            <button
              type="button"
              aria-expanded={sub}
              aria-haspopup="true"
              onClick={() => setSub((v) => !v)}
              className={tabClass(inInventario)}
            >
              Inventario de propiedades
              <ChevronDown className={`h-4 w-4 transition-transform ${sub ? "rotate-180" : ""}`} />
            </button>
            {sub && (
              <div className="absolute left-0 top-full w-[21rem] pt-1">
                <ul className="overflow-hidden rounded-2xl border-2 border-line bg-white py-1.5 shadow-card-float">
                  {INVENTARIO.map((item) => {
                    const active = item.href === "/propiedades" ? pathname === "/propiedades" : isActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`group/item block border-l-[3px] px-4 py-2.5 transition-colors hover:border-accent hover:bg-navy focus-visible:bg-navy ${
                            active ? "border-accent bg-brand-light" : "border-transparent"
                          }`}
                        >
                          <span className="block text-[0.95rem] font-semibold text-navy group-hover/item:text-white group-focus-visible/item:text-white">{item.label}</span>
                          <span className="block text-[0.82rem] text-ink group-hover/item:text-white/80 group-focus-visible/item:text-white/80">{item.hint}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
          <Link href={VENADOS.href} aria-current={inVenados ? "page" : undefined} className={tabClass(inVenados)}>
            {VENADOS.label}
          </Link>
          <Link
            href={CONTACTO.href}
            aria-current={isActive(pathname, CONTACTO.href) ? "page" : undefined}
            className={tabClass(isActive(pathname, CONTACTO.href))}
          >
            {CONTACTO.label}
          </Link>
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
            className={`inline-flex h-11 w-11 items-center justify-center rounded-full lg:hidden ${
              solid ? "text-navy hover:bg-surface" : "text-white hover:bg-white/10"
            }`}
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 top-16 z-[95] overflow-y-auto bg-white lg:hidden">
          <nav className="container-x flex flex-col py-4" aria-label="Móvil">
            {[{ label: "Inicio", href: "/" }, ...INVENTARIO, VENADOS, CONTACTO].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between border-b border-line py-4 text-[1.05rem] font-semibold text-navy"
              >
                {item.label}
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
