"use client";

import { useMemo, useState } from "react";
import PropertyCard from "./PropertyCard";
import { monthlyPayment, totalPrice, type Property } from "@/components/propiedades/data";

type Orden = "rec" | "precio" | "descuento" | "mensualidad" | "m2";

// En celular: carrusel horizontal con snap (se navega con el pulgar, como reels).
// En escritorio: grid de 4 columnas. Con `sortable` lleva pastillas de orden
// rápido; solo aparecen las que aplican al inventario que se muestra.
export default function PropertyRail({
  items,
  priorityFirst = false,
  sortable = false,
}: {
  items: Property[];
  priorityFirst?: boolean;
  sortable?: boolean;
}) {
  const [orden, setOrden] = useState<Orden>("rec");
  const opciones = useMemo(() => {
    const o: { id: Orden; label: string }[] = [{ id: "rec", label: "Recomendadas" }];
    if (items.filter((p) => totalPrice(p)).length > 1) o.push({ id: "precio", label: "Menor precio" });
    if (items.some((p) => p.descuentoPct)) o.push({ id: "descuento", label: "Mayor descuento" });
    if (items.filter((p) => monthlyPayment(p)).length > 1) o.push({ id: "mensualidad", label: "Menor mensualidad" });
    if (items.filter((p) => p.terrenoM2).length > 1) o.push({ id: "m2", label: "Más terreno" });
    return o;
  }, [items]);

  const lista = useMemo(() => {
    const inf = Number.POSITIVE_INFINITY;
    switch (orden) {
      case "precio":
        return [...items].sort((a, b) => (totalPrice(a) ?? inf) - (totalPrice(b) ?? inf));
      case "descuento":
        return [...items].sort((a, b) => (b.descuentoPct ?? 0) - (a.descuentoPct ?? 0));
      case "mensualidad":
        return [...items].sort((a, b) => (monthlyPayment(a) ?? inf) - (monthlyPayment(b) ?? inf));
      case "m2":
        return [...items].sort((a, b) => (b.terrenoM2 ?? 0) - (a.terrenoM2 ?? 0));
      default:
        return items;
    }
  }, [items, orden]);

  return (
    <div>
      {sortable && opciones.length > 2 && items.length > 2 && (
        <div className="no-scrollbar -mx-5 -mt-3 mb-5 flex items-center gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:-mt-5 sm:px-0" role="group" aria-label="Ordenar">
          {opciones.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={orden === o.id}
              onClick={() => setOrden(o.id)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[0.82rem] font-semibold transition-colors ${
                orden === o.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:scroll-px-0 sm:px-0 lg:grid-cols-3 xl:grid-cols-4">
        {lista.map((p, i) => (
          <PropertyCard
            key={p.id}
            p={p}
            priority={priorityFirst && i < 2}
            className="w-[82%] shrink-0 snap-start sm:w-auto"
          />
        ))}
      </div>
    </div>
  );
}
