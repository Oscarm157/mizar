"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users2,
  Building2,
  Newspaper,

  LogOut,
  ExternalLink,
  Menu,
  PanelLeftClose,
  Ellipsis,
  ChevronUp,
  X,
  MessagesSquare, Calculator, ListChecks, Settings, BookOpen } from "lucide-react";
import { Pencil } from "lucide-react";
import { temaDePantalla } from "@/lib/guia";
import Logo from "@/components/Logo";
import { ordenMenu, type CrmConfig } from "@/lib/crm-config-shared";
import { enterEditMode } from "@/app/admin/actions";

type Item = { key: string; href: string; label: string; icon: typeof Users2; also?: string[]; subs?: { href: string; label: string }[] };

const roleLabels: Record<string, string> = {
  developer: "Desarrollador",
  admin: "Administrador",
  agent: "Agente",
  viewer: "Lector",
};

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export function AppSidebar({
  user,
  showDashboard,
  showBlog,
  showUsers,
  menu,
  overdueCount = 0,
  menuOculto = false,
  logoutAction,
}: {
  user: { name: string; role: string };
  showDashboard: boolean;
  showBlog: boolean;
  showUsers: boolean;
  /** Orden y secciones ocultas que eligió el administrador. */
  menu: CrmConfig["menu"];
  overdueCount?: number;
  /** Cómo dejó el menú en este navegador (cookie crm_menu). */
  menuOculto?: boolean;
  logoutAction: () => void;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Lo que se usa poco va plegado para que el menú no se sature.
  const [mas, setMas] = useState(pathname === "/admin/guia");
  const [oculto, setOculto] = useState(menuOculto);
  const alternar = (v: boolean) => {
    setOculto(v);
    document.cookie = `crm_menu=${v ? "oculto" : "visible"}; path=/admin; max-age=31536000; samesite=lax`;
  };
  const tema = temaDePantalla(pathname);

  const todos: Item[] = [];
  if (showDashboard) todos.push({ key: "dashboard", href: "/admin", label: "Dashboard", icon: LayoutDashboard });
  todos.push({ key: "tareas", href: "/admin/tareas", label: "Mis tareas", icon: ListChecks });
  todos.push({
    key: "leads",
    href: "/admin/leads",
    label: "Leads",
    icon: Users2,
    subs: [
      { href: "/admin/leads", label: "Lista" },
      { href: "/admin/leads/kanban", label: "Kanban" },
      ...(showUsers ? [{ href: "/admin/leads/configuracion", label: "Configuración" }] : []),
    ],
  });
  if (showUsers) todos.push({ key: "conversaciones", href: "/admin/conversaciones", label: "Chats del bot (IA)", icon: MessagesSquare });
  todos.push({
    key: "propiedades",
    href: "/admin/propiedades",
    label: "Propiedades",
    icon: Building2,
    subs: showUsers
      ? [
          { href: "/admin/propiedades", label: "Todas" },
          { href: "/admin/propiedades/estados", label: "Estados" },
          { href: "/admin/propiedades/importar", label: "Subir desde Excel" },
          { href: "/admin/propiedades/tipos", label: "Tipos de propiedad" },
        ]
      : undefined,
  });
  todos.push({ key: "cotizador", href: "/admin/cotizador", label: "Cotizador", icon: Calculator });
  if (showBlog) todos.push({ key: "blog", href: "/admin/blog", label: "Blog", icon: Newspaper });
  if (showUsers) todos.push({ key: "configuracion", href: "/admin/configuracion/correos", label: "Configuración", icon: Settings, also: ["/admin/configuracion", "/admin/usuarios"],
      subs: [
        { href: "/admin/configuracion/correos", label: "Correos" },
        { href: "/admin/configuracion/menu", label: "Orden del menú" },
        { href: "/admin/usuarios", label: "Usuarios" },
      ],
    });

  const orden = ordenMenu(menu.orden);
  const pos = (k: string) => (orden.includes(k) ? orden.indexOf(k) : orden.length);
  const items = todos.filter((i) => !menu.ocultos.includes(i.key)).sort((a, b) => pos(a.key) - pos(b.key));

  const panel = (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <Link href="/admin" aria-label="Mizar" onClick={() => setOpen(false)}>
          <Logo dark />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid h-11 w-11 place-items-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Cerrar menú"
        >
          <X className="h-5 w-5" />
        </button>
        {/* A un clic; también está en "Más opciones" con su nombre. */}
        <button
          type="button"
          onClick={() => alternar(true)}
          title="Ocultar menú"
          aria-label="Ocultar menú"
          className="-mr-2 hidden h-10 w-10 place-items-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 lg:grid"
        >
          <PanelLeftClose className="h-[22px] w-[22px]" strokeWidth={1.9} />
        </button>
      </div>

      <nav aria-label="Secciones del CRM" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2.5 py-2">
        {items.map(({ href, label, icon: Icon, also, subs }) => {
          const active = isActive(pathname, href) || (also ?? []).some((h) => isActive(pathname, h));
          const abierta = active && subs;
          // La subsección activa es la de la ruta más específica.
          const actual = abierta
            ? [...subs].sort((a, b) => b.href.length - a.href.length).find((x) => isActive(pathname, x.href))?.href
            : undefined;
          return (
            <div key={href}>
            <Link
              href={href}
              // Con subsecciones, en el celular el menú sigue abierto para elegir una.
              onClick={() => !subs && setOpen(false)}
              aria-current={active && !subs ? "page" : undefined}
              className={`flex items-center gap-3 rounded-lg px-2.5 py-2 text-[0.9rem] font-medium transition-colors ${
                abierta
                  ? "text-white"
                  : active
                    ? "bg-white font-semibold text-navy"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              {label}
              {href === "/admin/tareas" && overdueCount > 0 && (
                <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-[#be123c] px-1.5 text-[10.5px] font-semibold tabular-nums text-white">
                  {overdueCount > 99 ? "99+" : overdueCount}
                </span>
              )}
            </Link>
            {abierta && (
              <ul className="mb-1.5 ml-[1.15rem] mt-0.5 space-y-0.5 border-l-2 border-white/30 pl-2.5">
                {subs.map((x) => (
                  <li key={x.href}>
                    <Link
                      href={x.href}
                      onClick={() => setOpen(false)}
                      aria-current={x.href === actual ? "page" : undefined}
                      className={`flex min-h-11 items-center rounded-lg px-2.5 py-1 lg:min-h-[34px] text-[0.86rem] transition-colors ${
                        x.href === actual ? "bg-white font-semibold text-navy" : "font-medium text-white/80 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {x.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 px-2.5 py-2.5">
        <button
          type="button"
          onClick={() => setMas((v) => !v)}
          aria-expanded={mas}
          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-[0.88rem] font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:py-2"
        >
          <Ellipsis className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
          Más opciones
          <ChevronUp className={`ml-auto h-4 w-4 transition-transform ${mas ? "rotate-180" : ""}`} strokeWidth={2} />
        </button>
        {mas && (
          <div className="mb-1 ml-[1.1rem] mt-0.5 border-l-2 border-white/30 pl-2">
            <button
              type="button"
              onClick={() => alternar(true)}
              className="hidden w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.85rem] lg:py-1.5 font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white lg:flex"
            >
              <PanelLeftClose className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              Ocultar menú
            </button>
            {/* Abre la guía en el tema de la pantalla actual. */}
            <Link
              href={`/admin/guia${tema ? `?tema=${tema}` : ""}`}
              onClick={() => setOpen(false)}
              className={`flex min-h-11 lg:min-h-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.85rem] lg:py-1.5 font-medium transition-colors ${
                pathname === "/admin/guia" ? "bg-white font-semibold text-navy" : "text-white/80 hover:bg-white/8 hover:text-white"
              }`}
            >
              <BookOpen className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              Guía de uso
            </Link>
            <Link
              href="/"
              className="flex min-h-11 lg:min-h-0 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.85rem] lg:py-1.5 font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
              Ver sitio
            </Link>

            {/* Editar el sitio pide ser administrador. */}
            {showUsers && (
              <form action={enterEditMode}>
                <button
                  type="submit"
                  className="flex min-h-11 lg:min-h-0 w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.85rem] lg:py-1.5 font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Pencil className="h-[18px] w-[18px] shrink-0" strokeWidth={1.9} />
                  Editar sitio
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-1.5 flex items-center gap-2.5 rounded-lg bg-white/5 px-2.5 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-[0.8rem] font-semibold text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[0.85rem] font-semibold text-white">
              {user.name}
            </span>
            <span className="block text-[0.72rem] text-white/55">
              {roleLabels[user.role] ?? user.role}
            </span>
          </span>
          <form action={logoutAction}>
            <button
              type="submit"
              aria-label="Cerrar sesión"
              className="grid h-11 w-11 place-items-center rounded-lg text-white/60 lg:h-9 lg:w-9 transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Top bar móvil */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <Link href="/admin" aria-label="Mizar">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="-mr-2 grid h-11 w-11 place-items-center rounded-lg text-navy transition-colors hover:bg-surface"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Sidebar fijo desktop */}
      {oculto ? (
        <button
          type="button"
          data-menu-oculto
          onClick={() => alternar(false)}
          className="fixed inset-y-0 left-0 z-30 hidden w-11 flex-col items-center gap-3 bg-navy pt-5 text-white transition-colors hover:bg-[#0a2f7a] lg:flex"
        >
          <Menu className="h-6 w-6" aria-hidden />
          <span className="rotate-180 text-[0.9rem] font-semibold [writing-mode:vertical-rl]">Mostrar menú</span>
        </button>
      ) : (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-58 lg:block">{panel}</aside>
      )}

      {/* Drawer móvil */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-navy/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-64 shadow-xl">{panel}</div>
        </div>
      )}
    </>
  );
}
