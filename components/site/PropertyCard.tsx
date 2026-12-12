import Image from "next/image";
import Link from "next/link";
import { BedDouble, Bath, Car, Ruler, Home, MapPin } from "lucide-react";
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
  const specs = [
    p.terrenoM2 ? { icon: Ruler, label: formatM2(p.terrenoM2)!, title: "Terreno" } : null,
    p.construccionM2 ? { icon: Home, label: formatM2(p.construccionM2)!, title: "Construcción" } : null,
    p.recamaras ? { icon: BedDouble, label: String(p.recamaras), title: "Recámaras" } : null,
    p.banos ? { icon: Bath, label: p.banos, title: "Baños" } : null,
    p.estacionamientos ? { icon: Car, label: String(p.estacionamientos), title: "Estacionamientos" } : null,
  ].filter(Boolean) as { icon: typeof Ruler; label: string; title: string }[];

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
        {p.descuentoPct ? (
          <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-[0.78rem] font-bold text-white shadow-sm">
            -{p.descuentoPct}%
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-[0.82rem] text-ink">
          <MapPin className="h-3.5 w-3.5" />
          {p.city}, {stateName(p.estado)}
        </p>
        <h3 className="mt-1.5 text-[1.08rem] font-semibold leading-snug text-navy">{p.title}</h3>
        <p className="text-[0.82rem] text-ink">{tipoLabel[p.tipo]}{p.desarrollo && p.desarrollo !== p.title ? ` · ${p.desarrollo}` : ""}</p>

        {specs.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[0.82rem] text-ink">
            {specs.slice(0, 4).map((s) => (
              <li key={s.title} className="flex items-center gap-1.5" title={s.title}>
                <s.icon className="h-4 w-4 text-navy/60" />
                {s.label}
              </li>
            ))}
          </ul>
        )}

        {isCesion && p.etapaLegal && (
          <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-[0.74rem] font-medium leading-snug text-ink">
            {p.etapaLegal}
          </p>
        )}

        <div className="mt-auto pt-5">
          {isCesion && p.valorEstimado ? (
            <p className="text-[0.8rem] text-ink/70 line-through">{formatMoney(p.valorEstimado, p.moneda)}</p>
          ) : null}
          <p className="text-[1.25rem] font-bold tracking-tight text-navy">{priceLabel(p)}</p>
          {mensual ? (
            <p className="mt-0.5 text-[0.84rem] font-medium text-accent">
              Desde {formatMoney(Math.round(mensual), p.moneda)} al mes
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
