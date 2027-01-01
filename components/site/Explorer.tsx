"use client";

import { Suspense, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import PropertyCard from "./PropertyCard";
import {
  monthlyPayment,
  nombreTipo,
  totalPrice,
  type Property,
  type TipoInmueble,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import { openChat, openLead } from "@/lib/ui-events";

type Orden = "recomendadas" | "precio-asc" | "precio-desc" | "descuento" | "mensualidad";

const ORDENES: { value: Orden; label: string }[] = [
  { value: "recomendadas", label: "Recomendadas" },
  { value: "precio-asc", label: "Menor precio" },
  { value: "precio-desc", label: "Mayor precio" },
  { value: "descuento", label: "Mayor descuento" },
  { value: "mensualidad", label: "Menor mensualidad" },
];

/**
 * Listado filtrable. Los filtros viven en la URL (?estado=&tipo=&orden=) para que
 * los anuncios, el Finder y el chat puedan mandar a un filtro exacto y para que
 * el botón atrás del celular funcione como se espera.
 */
export default function Explorer(props: { items: Property[]; label: string }) {
  return (
    <Suspense fallback={<Grid items={props.items} label={props.label} />}>
      <ExplorerInner {...props} />
    </Suspense>
  );
}

function ExplorerInner({ items, label }: { items: Property[]; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const estado = params.get("estado") ?? "";
  const tipo = (params.get("tipo") ?? "") as TipoInmueble | "";
  const orden = (params.get("orden") ?? "recomendadas") as Orden;

  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const estadosDisponibles = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of items) m.set(p.estado, (m.get(p.estado) ?? 0) + 1);
    return [...m.entries()]
      .map(([slug, n]) => ({ slug, n, name: stateName(slug) }))
      .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
  }, [items]);

  const tiposDisponibles = useMemo(() => {
    const set = new Set(items.map((p) => p.tipo));
    return [...set];
  }, [items]);

  const hasDescuento = items.some((p) => p.descuentoPct);
  const hasMensualidad = items.some((p) => monthlyPayment(p));
  const ordenes = ORDENES.filter(
    (o) => (o.value !== "descuento" || hasDescuento) && (o.value !== "mensualidad" || hasMensualidad)
  );

  const filtered = useMemo(() => {
    const out = items.filter((p) => (!estado || p.estado === estado) && (!tipo || p.tipo === tipo));
    const price = (p: Property) => totalPrice(p) ?? Number.POSITIVE_INFINITY;
    switch (orden) {
      case "precio-asc":
        return [...out].sort((a, b) => price(a) - price(b));
      case "precio-desc":
        return [...out].sort((a, b) => (totalPrice(b) ?? 0) - (totalPrice(a) ?? 0));
      case "descuento":
        return [...out].sort((a, b) => (b.descuentoPct ?? 0) - (a.descuentoPct ?? 0));
      case "mensualidad":
        return [...out].sort(
          (a, b) => (monthlyPayment(a) ?? Number.POSITIVE_INFINITY) - (monthlyPayment(b) ?? Number.POSITIVE_INFINITY)
        );
      default:
        return out;
    }
  }, [items, estado, tipo, orden]);

  const activeFilters = Boolean(estado || tipo);

  return (
    <div>
      {/* Barra de filtros: chips de estado con scroll horizontal (pulgar).
          Con menos de 4 propiedades no aporta nada y solo empuja el inventario. */}
      {items.length >= 4 && (
      <div className="sticky top-16 z-20 -mx-5 border-b border-line bg-white/90 px-5 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-4 lg:top-[4.5rem]">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <Chip active={!estado} onClick={() => set("estado", "")}>
            Todo México <span className="opacity-60">{items.length}</span>
          </Chip>
          {estadosDisponibles.map((e) => (
            <Chip key={e.slug} active={estado === e.slug} onClick={() => set("estado", estado === e.slug ? "" : e.slug)}>
              {e.name} <span className="opacity-60">{e.n}</span>
            </Chip>
          ))}
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          {tiposDisponibles.length > 1 && (
            <select
              aria-label="Tipo de inmueble"
              value={tipo}
              onChange={(e) => set("tipo", e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-full border border-line bg-white px-3 text-[0.85rem] font-medium text-navy sm:flex-none sm:px-4"
            >
              <option value="">Todos los tipos</option>
              {tiposDisponibles.map((t) => (
                <option key={t} value={t}>
                  {nombreTipo(items.find((p) => p.tipo === t)!)}
                </option>
              ))}
            </select>
          )}
          {ordenes.length > 1 && (
            <select
              aria-label="Ordenar"
              value={orden}
              onChange={(e) => set("orden", e.target.value === "recomendadas" ? "" : e.target.value)}
              className="h-9 min-w-0 flex-1 rounded-full border border-line bg-white px-3 text-[0.85rem] font-medium text-navy sm:flex-none sm:px-4"
            >
              {ordenes.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          )}
          <p className="ml-auto hidden shrink-0 text-[0.85rem] text-ink sm:block" aria-live="polite">
            <strong className="text-navy">{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "resultado" : "resultados"}
          </p>
          {activeFilters && (
            <button
              type="button"
              onClick={() => router.replace(pathname, { scroll: false })}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[0.85rem] font-medium text-accent hover:bg-accent-light"
            >
              <X className="h-4 w-4" /> Limpiar
            </button>
          )}
        </div>
      </div>
      )}

      {filtered.length > 0 ? (
        <Grid items={filtered} label={label} />
      ) : (
        <div className="mt-8 rounded-3xl bg-surface p-8 text-center">
          <p className="text-[1.15rem] font-semibold text-navy">
            Aún no tenemos {label.toLowerCase()} publicadas{estado ? ` en ${stateName(estado)}` : ""}.
          </p>
          <p className="mx-auto mt-2 max-w-md text-ink">
            Parte del inventario aún no está publicado. Déjanos tus datos y te avisaremos.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              className="btn-accent"
              onClick={() =>
                openLead({
                  title: "Aviso de nuevas opciones",
                  interes: label,
                  mensaje: estado ? `Busco ${label.toLowerCase()} en ${stateName(estado)}` : undefined,
                })
              }
            >
              Recibir aviso
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() =>
                openChat(
                  estado ? `Busco ${label.toLowerCase()} en ${stateName(estado)}` : `Busco ${label.toLowerCase()}`
                )
              }
            >
              <MessageCircle className="h-4 w-4" /> Preguntar al asesor
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Grid({ items, label }: { items: Property[]; label: string }) {
  // Una sola propiedad: tarjeta horizontal a todo lo ancho, no una tarjeta
  // huérfana en una rejilla de tres.
  if (items.length === 1) {
    return (
      <div className="mt-6">
        <PropertyCard p={items[0]} priority wide />
        <MasInventario label={label} linea />
      </div>
    );
  }
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((p, i) => (
        <PropertyCard key={p.id} p={p} priority={i < 2} />
      ))}
      {items.length === 2 && <MasInventario label={label} />}
    </div>
  );
}

/** Captación para quien no encontró lo que buscaba cuando hay poco inventario. */
function MasInventario({ label, linea = false }: { label: string; linea?: boolean }) {
  const botones = (
    <div className="flex shrink-0 flex-wrap gap-3">
      <button
        type="button"
        className="btn-accent"
        onClick={() => openLead({ title: "Aviso de nuevas opciones", interes: label })}
      >
        Recibir aviso
      </button>
      <button type="button" className="btn-outline" onClick={() => openChat(`Busco ${label.toLowerCase()}`)}>
        Preguntar
      </button>
    </div>
  );
  if (linea) {
    return (
      <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-[0.98rem] leading-relaxed text-ink">
          <strong className="text-navy">Próximamente más opciones {label.toLowerCase()}.</strong> Indícanos qué buscas y te
          enviaremos opciones antes de publicarlas.
        </p>
        {botones}
      </div>
    );
  }
  return (
    <div className="flex flex-col justify-between gap-6 rounded-2xl border border-line bg-canvas p-6 sm:p-7">
      <div>
        <p className="font-display text-[1.25rem] font-bold leading-snug text-navy">
          Próximamente más opciones {label.toLowerCase()}
        </p>
        <p className="mt-2 text-[0.95rem] leading-relaxed text-ink">
          Parte del inventario aún no está publicado. Indícanos qué buscas y te enviaremos opciones antes de publicarlas.
        </p>
      </div>
      {botones}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.85rem] font-medium transition-colors ${
        active ? "bg-navy text-white" : "bg-surface text-navy hover:bg-brand-light"
      }`}
    >
      {children}
    </button>
  );
}
