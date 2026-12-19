"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import EstadosGrid from "./EstadosGrid";
import type { Estado } from "@/lib/properties";

export type OrdenEstados = "propiedades" | "az";

export function sortEstados<T extends { name: string; contador: number }>(list: T[], orden: OrdenEstados): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "es");
  return [...list].sort(orden === "az" ? byName : (a, b) => b.contador - a.contador || byName(a, b));
}

/** Selector "Más propiedades / A–Z" con el mismo look en toda la página. */
export function OrdenToggle({
  value,
  onChange,
  compact = false,
}: {
  value: OrdenEstados;
  onChange: (v: OrdenEstados) => void;
  /** Versión de texto para paneles angostos (filtros). */
  compact?: boolean;
}) {
  const opts: { v: OrdenEstados; label: string }[] = [
    { v: "propiedades", label: "Más propiedades" },
    { v: "az", label: "A–Z" },
  ];
  if (compact) {
    return (
      <div role="group" aria-label="Ordenar estados" className="flex items-center gap-3 text-[0.8rem]">
        {opts.map((o) => (
          <button
            key={o.v}
            type="button"
            aria-pressed={value === o.v}
            onClick={() => onChange(o.v)}
            className={value === o.v ? "font-semibold text-navy underline underline-offset-4" : "text-ink hover:text-navy"}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }
  return (
    <div role="group" aria-label="Ordenar estados" className="inline-flex rounded-full bg-surface p-1">
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={value === o.v}
          onClick={() => onChange(o.v)}
          className={`rounded-full px-3.5 py-1.5 text-[0.85rem] font-semibold transition-colors ${
            value === o.v ? "bg-navy text-white" : "text-navy hover:bg-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Vitrina de /estados con orden elegible: los que tienen foto en tarjeta y el
// resto en lista, ambos con el mismo orden.
export default function EstadosOrden({ conFoto, sinFoto }: { conFoto: Estado[]; sinFoto: Estado[] }) {
  const [orden, setOrden] = useState<OrdenEstados>("propiedades");
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <p className="text-[0.95rem] text-ink">Ordenar por</p>
        <OrdenToggle value={orden} onChange={setOrden} />
      </div>
      <EstadosGrid estados={sortEstados(conFoto, orden)} />
      {sinFoto.length > 0 && (
        <ul className="mt-6 grid gap-x-8 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {sortEstados(sinFoto, orden).map((e) => (
            <li key={e.slug} className="border-b border-line">
              <Link
                href={`/estados/${e.slug}`}
                className="flex items-center justify-between gap-3 py-4 text-navy hover:text-accent"
              >
                <span className="font-semibold">{e.name}</span>
                <span className="flex items-center gap-1 text-[0.9rem] text-ink">
                  {e.contador > 0 ? `${e.contador} ${e.contador === 1 ? "propiedad" : "propiedades"}` : "Ver"}
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
