import type { LucideIcon } from "lucide-react";

/**
 * Cabecera de sección del CRM: chip de icono en color de marca + título con
 * peso real y borde inferior. Ancla visualmente el inicio de cada bloque,
 * en lugar del eyebrow gris diminuto que se perdía.
 */
export function SectionHead({
  icon: Icon,
  title,
  action,
}: {
  icon: LucideIcon;
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="section-head">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-light text-brand">
        <Icon className="size-4" strokeWidth={2} />
      </span>
      <h2 className="font-display text-[15px] font-semibold tracking-tight text-navy">
        {title}
      </h2>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}
