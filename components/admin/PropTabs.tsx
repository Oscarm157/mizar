import Link from "next/link";

const TABS = [
  { key: "propiedades", label: "Propiedades", href: "/admin/propiedades" },
  { key: "estados", label: "Estados", href: "/admin/propiedades/estados" },
] as const;

/** Pestañas de la sección Propiedades del panel: el inventario y la vitrina de estados. */
export default function PropTabs({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <nav aria-label="Secciones de propiedades" className="mb-6 flex gap-1 border-b-2 border-line">
      {TABS.map((t) => {
        const on = t.key === active;
        return (
          <Link
            key={t.key}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`-mb-0.5 inline-flex min-h-11 items-center border-b-[3px] px-4 text-[0.95rem] font-semibold transition-colors ${
              on ? "border-accent text-navy" : "border-transparent text-ink hover:text-navy"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
