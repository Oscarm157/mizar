import type { ReactNode } from "react";

/**
 * Encabezado único de todas las pantallas del panel (mismo tamaño, altura y
 * margen): h1 + descripción opcional, con acciones a la derecha (filtros, botones).
 */
export function PageHeader({
  title,
  description,
  actions,
  children,
}: {
  /** Ya no se muestra (se quitaron las etiquetas en mayúsculas); se acepta por compatibilidad. */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[1.6rem] font-semibold leading-9 tracking-tight text-navy sm:text-[1.75rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-3xl text-[0.95rem] leading-relaxed text-ink">{description}</p>
        )}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
