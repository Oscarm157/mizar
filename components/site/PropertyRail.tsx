import PropertyCard from "./PropertyCard";
import type { Property } from "@/components/propiedades/data";

// En celular: carrusel horizontal con snap (se navega con el pulgar, como reels).
// En escritorio: grid de 4 columnas.
export default function PropertyRail({ items, priorityFirst = false }: { items: Property[]; priorityFirst?: boolean }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:scroll-px-0 sm:px-0 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((p, i) => (
        <PropertyCard
          key={p.id}
          p={p}
          priority={priorityFirst && i < 2}
          className="w-[82%] shrink-0 snap-start sm:w-auto"
        />
      ))}
    </div>
  );
}
