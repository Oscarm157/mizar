import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import {
  categoriaInfo,
  formatM2,
  formatMoney,
  monthlyPayment,
  priceLabel,
  tipoLabel,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import { coverImage } from "@/lib/cover-image";

export default function PropertyCard({
  p,
  priority = false,
  className = "",
}: {
  p: Property;
  priority?: boolean;
  className?: string;
}) {
  const mensual = monthlyPayment(p);
  const cover = coverImage(p);
  const isCesion = p.categoria === "cesion";
  // Precio anterior: valor estimado (cesiones) o el que implica el descuento.
  const antes =
    (isCesion && p.valorEstimado) ||
    (p.descuentoPct && p.precio ? Math.round(p.precio / (1 - p.descuentoPct / 100) / 1000) * 1000 : null);
  // Texto en lugar de íconos: "160 m² terreno · 3 rec." se entiende sin adivinar.
  const specs = [
    p.terrenoM2 ? { label: formatM2(p.terrenoM2)!, short: "terreno", title: "Terreno" } : null,
    p.construccionM2 ? { label: formatM2(p.construccionM2)!, short: "constr.", title: "Construcción" } : null,
    p.recamaras ? { label: String(p.recamaras), short: "rec.", title: "Recámaras" } : null,
    p.banos ? { label: p.banos, short: "baños", title: "Baños" } : null,
  ].filter(Boolean) as { label: string; short: string; title: string }[];

  return (
    <Link
      href={`/propiedades/${p.slug}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-card ${className}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-surface">
        <Image
          src={cover.src}
          alt={cover.zona ? `${stateName(p.estado)}, foto de la zona` : `${p.title}, ${p.city}`}
          fill
          priority={priority}
          sizes="(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 320px"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-3 py-1 text-[0.72rem] font-semibold text-navy shadow-sm">
            {categoriaInfo[p.categoria].short}
          </span>
          {p.financiamiento && (
            <span className="rounded-full bg-accent px-3 py-1 text-[0.72rem] font-semibold text-white shadow-sm">
              Financiamiento
            </span>
          )}
        </div>
        {cover.zona && (
          <span className="absolute bottom-3 left-3 rounded-full bg-navy/80 px-2.5 py-1 text-[0.7rem] font-medium text-white">
            Foto de la zona
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[1.1rem] font-semibold leading-snug text-navy">{p.title}</h3>
        <p className="mt-1 flex items-start gap-1.5 text-[0.85rem] leading-snug text-ink">
          <MapPin className="mt-[0.15rem] h-3.5 w-3.5 shrink-0" />
          <span>
            {tipoLabel[p.tipo]} en {p.city}, {stateName(p.estado)}
          </span>
        </p>

        {specs.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-3.5 gap-y-0.5 text-[0.85rem] text-ink">
            {specs.slice(0, 4).map((s) => (
              <li key={s.title} className="whitespace-nowrap">
                <span className="font-medium text-navy">{s.label}</span> {s.short}
              </li>
            ))}
          </ul>
        )}

        {isCesion && p.etapaLegal && <p className="mt-2 text-[0.8rem] text-ink/80">{etapaCorta(p.etapaLegal)}</p>}

        <div className="mt-auto border-t border-line pt-4 [margin-top:max(1rem,auto)]">
          {antes && antes > (p.precio ?? 0) ? (
            <p className="flex flex-wrap items-center gap-x-2 text-[0.82rem]">
              <span className="text-ink/70 line-through">{formatMoney(antes, p.moneda)}</span>
              {p.descuentoPct ? (
                <span className="rounded-md bg-accent/10 px-1.5 py-0.5 font-semibold text-accent">-{p.descuentoPct}%</span>
              ) : null}
            </p>
          ) : null}
          <p className="text-[1.3rem] font-bold tracking-tight text-navy">{priceLabel(p)}</p>
          {mensual ? (
            <p className="text-[0.85rem] font-medium text-accent">
              Desde {formatMoney(Math.round(mensual), p.moneda)} al mes
            </p>
          ) : antes && p.precio && antes > p.precio ? (
            <p className="text-[0.85rem] font-medium text-accent">Ahorras {formatMoney(antes - p.precio, p.moneda)}</p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

/** "Etapa Final (70% - 90% de Avance Legal)" → "Etapa final · 70–90% de avance legal". */
function etapaCorta(t: string) {
  const m = t.match(/^(.*?)\s*\((\d+)%\s*-\s*(\d+)%\s*de\s*avance\s*legal\)/i);
  if (!m) return t;
  return `${m[1].charAt(0).toUpperCase()}${m[1].slice(1).toLowerCase()} · ${m[2]}–${m[3]}% de avance legal`;
}
