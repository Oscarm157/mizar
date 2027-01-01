"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, MessageCircle, ChevronRight, ChevronDown, ArrowRight, ArrowUpRight, Phone } from "lucide-react";
import Logo from "@/components/Logo";
import { openChat, openWhatsApp } from "@/lib/ui-events";
import { CONTACT, telHref, waLink } from "@/lib/contact";

// Menú: el inventario completo vive en un submenú; Los Venados conserva su pestaña propia.
const INVENTARIO: { label: string; href: string; hint: string }[] = [
  { label: "Todo el inventario", href: "/propiedades", hint: "Todas las propiedades, con buscador" },
  { label: "Propiedades TOP", href: "/top", hint: "Lo mejor del inventario para invertir" },
  { label: "Entregas inmediatas", href: "/entregas-inmediatas", hint: "Casas listas para vivir o rentar" },
  { label: "Terrenos", href: "/terrenos", hint: "Lotes, terrenos y desarrollos" },
  { label: "Cesiones de derechos", href: "/cesiones", hint: "Remates hipotecarios, de contado" },
];
// Menú amplio de escritorio: las mismas rutas, en dos columnas con su explicación.
const MEGA: { title: string; items: { label: string; href: string; hint: string }[] }[] = [
  {
    title: "Propiedades",
    items: [
      { label: "Todo el inventario", href: "/propiedades", hint: "Todas las propiedades, con buscador por ciudad, tipo y precio." },
      { label: "Propiedades TOP", href: "/top", hint: "Las opciones que nuestro equipo recomienda para invertir." },
      { label: "Entregas inmediatas", href: "/entregas-inmediatas", hint: "Casas y departamentos listos para vivir o rentar." },
    ],
  },
  {
    title: "Terrenos e inversión",
    items: [
      { label: "Terrenos", href: "/terrenos", hint: "Lotes, terrenos y desarrollos, varios con pago a mensualidades." },
      { label: "Cesiones de derechos", href: "/cesiones", hint: "Propiedades de remate hipotecario, de contado y ante notario." },
      { label: "Propiedades por estado", href: "/estados", hint: "Consulta las propiedades disponibles en cada estado." },
    ],
  },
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

const mRow = (active: boolean) =>
  `flex items-center justify-between gap-3 border-b border-line py-3 text-[1.05rem] font-semibold ${active ? "text-accent" : "text-navy"}`;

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
            className="flex items-stretch"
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
              Inventario
              <ChevronDown className={`h-4 w-4 transition-transform ${sub ? "rotate-180" : ""}`} />
            </button>
            {sub && (
              <div className="fixed inset-x-0 top-[4.5rem] border-b-2 border-line bg-white shadow-[0_24px_40px_-24px_rgba(1,31,91,0.45)]">
                <div className="container-x grid grid-cols-[1fr_1fr_20rem] gap-10 py-8 xl:gap-14">
                  {MEGA.map((col) => (
                    <div key={col.title}>
                      <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-navy">{col.title}</p>
                      <ul className="mt-3 divide-y divide-line">
                        {col.items.map((item) => {
                          const active = item.href === "/propiedades" ? pathname === "/propiedades" : isActive(pathname, item.href);
                          return (
                            <li key={item.href}>
                              <Link
                                href={item.href}
                                aria-current={active ? "page" : undefined}
                                className="group/item -mx-3 my-1 block rounded-xl px-3 py-2.5 transition-colors hover:bg-navy focus-visible:bg-navy"
                              >
                                <span className={`flex items-center gap-2 text-[1.02rem] font-semibold group-hover/item:text-white group-focus-visible/item:text-white ${active ? "text-accent-dark" : "text-navy"}`}>
                                  {item.label}
                                  <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover/item:translate-x-0 group-hover/item:opacity-100" />
                                </span>
                                <span className="mt-0.5 block text-[0.88rem] leading-snug text-ink group-hover/item:text-white/80 group-focus-visible/item:text-white/80">{item.hint}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                  <div>
                    <p className="text-[0.72rem] font-bold uppercase tracking-[0.16em] text-ink/70">Desarrollo destacado</p>
                    <Link href={VENADOS.href} className="group/card relative mt-3 block h-[15.5rem] overflow-hidden rounded-2xl bg-navy">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/img/propiedades/los-venados-terreno.webp" alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105" />
                      <span className="absolute inset-0 bg-gradient-to-t from-navy via-navy/55 to-navy/10" />
                      <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                        <span className="inline-block rounded-full bg-white/15 px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.08em] backdrop-blur">Tijuana, B.C.</span>
                        <span className="mt-2 block font-display text-[1.3rem] font-bold leading-tight">Los Venados</span>
                        <span className="mt-1 block text-[0.88rem] text-white/85">Lotes desde 40,000 USD · 10% de enganche y 120 mensualidades</span>
                        <span className="mt-3 inline-flex items-center gap-1.5 text-[0.92rem] font-semibold">
                          Ver desarrollo <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover/card:translate-x-0.5" />
                        </span>
                      </span>
                    </Link>
                    <Link href="/propiedades" className="mt-4 inline-flex items-center gap-1.5 text-[0.95rem] font-semibold text-navy hover:text-accent-dark">
                      Ver todo el inventario <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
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
            href={telHref()}
            title={`Llamar al ${CONTACT.phoneDisplay}`}
            aria-label={`Llámanos al ${CONTACT.phoneDisplay}`}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-navy px-4 py-2 text-[0.95rem] font-bold text-navy transition-colors hover:bg-navy hover:text-white lg:inline-flex"
          >
            <Phone className="h-4 w-4 shrink-0" strokeWidth={2.4} />
            Llámanos
            <span className="hidden font-semibold xl:inline">· {CONTACT.phoneDisplay}</span>
          </a>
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
          <nav className="container-x flex min-h-full flex-col pb-4 pt-2" aria-label="Móvil">
            <Link href="/" className={mRow(pathname === "/")}>
              Inicio
              <ChevronRight className="h-5 w-5 text-ink/50" />
            </Link>

            <p className="mt-3 text-[0.72rem] font-bold uppercase tracking-[0.08em] text-ink/70">Inventario</p>
            <div className="mt-1.5 divide-y divide-line overflow-hidden rounded-2xl border-2 border-line">
              {INVENTARIO.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 ${active ? "bg-navy" : "bg-white active:bg-brand-light"}`}
                  >
                    <span className="min-w-0">
                      <span className={`block text-[1rem] font-semibold leading-tight ${active ? "text-white" : "text-navy"}`}>{item.label}</span>
                      <span className={`block truncate text-[0.8rem] ${active ? "text-white/75" : "text-ink/75"}`}>{item.hint}</span>
                    </span>
                    <ChevronRight className={`h-5 w-5 shrink-0 ${active ? "text-white/70" : "text-ink/50"}`} />
                  </Link>
                );
              })}
            </div>

            <Link href={VENADOS.href} className={`mt-2 ${mRow(isActive(pathname, VENADOS.href))}`}>
              <span>
                <span className="block leading-tight">Desarrollo Los Venados</span>
                <span className="block text-[0.8rem] font-normal text-ink/75">Terrenos a mensualidades en Tijuana</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink/50" />
            </Link>
            <Link href={CONTACTO.href} className={mRow(isActive(pathname, CONTACTO.href))}>
              {CONTACTO.label}
              <ChevronRight className="h-5 w-5 text-ink/50" />
            </Link>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/calculadora" className="rounded-xl border-2 border-line px-3 py-2.5 text-center text-[0.9rem] font-semibold text-navy">
                Calculadora
              </Link>
              <Link href="/estados" className="rounded-xl border-2 border-line px-3 py-2.5 text-center text-[0.9rem] font-semibold text-navy">
                Por estado
              </Link>
            </div>

            <div className="mt-auto grid gap-2 pt-4">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openChat();
                }}
                className="btn-accent w-full !py-3.5"
              >
                <MessageCircle className="h-5 w-5" />
                Chatear con la asesora Mariana
              </button>
              <a
                href={waLink()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault();
                  setOpen(false);
                  openWhatsApp();
                }}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#17a34a] py-3.5 text-[1rem] font-bold text-white"
              >
                WhatsApp
                <ArrowUpRight className="h-[1.15rem] w-[1.15rem]" strokeWidth={2.6} />
              </a>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
