import Link from "next/link";

const TABS = [
  { key: "reglas", href: "/admin/configuracion", label: "Reparto de leads y automatizaciones" },
  { key: "usuarios", href: "/admin/usuarios", label: "Usuarios" },
] as const;

/** Pestañas de la sección Configuración (reglas del CRM y usuarios). */
export function ConfigTabs({ actual }: { actual: (typeof TABS)[number]["key"] }) {
  return (
    <nav className="mb-5 flex flex-wrap gap-1.5" aria-label="Configuración">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === actual ? "page" : undefined}
          className={`inline-flex h-10 items-center rounded-lg border-2 px-3.5 text-[13px] font-semibold ${
            t.key === actual ? "border-navy bg-navy text-white" : "border-navy/25 bg-white text-navy hover:border-navy/50"
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
