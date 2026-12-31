import Image from "next/image";
import Link from "next/link";
import { totalPrice,
  formatBanos,
  categoriaInfo,
  formatM2,
  formatMoney,
  monthlyPayment,
  priceLabel,
  nombreTipo,
  claseTipo,
  cuartosLabel,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import { coverImage } from "@/lib/cover-image";

export default function PropertyCard({
  p,
  priority = false,
  className = "",
  wide = false,
}: {
  p: Property;
  priority?: boolean;
  className?: string;
  /** Tarjeta horizontal a todo lo ancho (escritorio) para cuando es la única del listado. */
  wide?: boolean;
}) {
  const mensual = monthlyPayment(p);
  const cover = coverImage(p);
  const isCesion = p.categoria === "cesion";
  // Valor estimado guardado (el mismo de la ficha); si no hay, el que implica el descuento.
  const antes =
    p.valorEstimado ||
    (p.descuentoPct && p.precio ? Math.round(p.precio / (1 - p.descuentoPct / 100) / 1000) * 1000 : null);
  // Texto en lugar de íconos: "160 m² terreno · 3 rec." se entiende sin adivinar.
  const specs = [
    p.terrenoM2 ? { label: formatM2(p.terrenoM2)!, short: "terreno", title: "Terreno" } : null,
    p.construccionM2 ? { label: formatM2(p.construccionM2)!, short: "constr.", title: "Construido" } : null,
    p.recamaras && (p.recamaras <= 8 || claseTipo(p.tipo) === "hospedaje") ? { label: String(p.recamaras), short: cuartosLabel(p.tipo).corto, title: cuartosLabel(p.tipo).largo } : null,
    formatBanos(p.banos) && Number(p.banos) <= 8 ? { label: formatBanos(p.banos)!, short: "baños", title: "Baños" } : null,
  ].filter(Boolean) as { label: string; short: string; title: string }[];

  const ahorro = antes && p.precio && antes > p.precio ? antes - p.precio : null;
  const etapa = p.etapaLegal ? etapaCorta(p.etapaLegal) : "";
  // "compra-venta sin posesión" no cabe con el prefijo: se abrevia a "Venta sin posesión".
  const etiqueta = !isCesion || !etapa
    ? categoriaInfo[p.categoria].short
    : etapa.startsWith("compra-venta")
      ? etapa.replace("compra-venta", "Venta")
      : `Cesión, ${etapa}`;
  // "Casa en Aguascalientes" y no "Casa en Aguascalientes, Aguascalientes".
  const estado = stateName(p.estado);
  const lugar = `${nombreTipo(p)} en ${p.city}${p.city.trim().toLowerCase() === estado.toLowerCase() ? "" : `, ${estado}`}`;

  // Las fotos actuales ya traen descuento, ciudad y precio impresos: sobre la
  // foto no va nada; las etiquetas viven en el cuerpo de la tarjeta.
  return (
    <Link
      href={`/propiedades/${p.slug}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card-sm transition-shadow duration-300 hover:shadow-card ${wide ? "lg:flex-row" : ""} ${className}`}
    >
      <div
        className={`relative aspect-[16/10] overflow-hidden bg-surface sm:aspect-[4/3] ${
          wide ? "lg:aspect-auto lg:min-h-[380px] lg:w-[56%] lg:shrink-0" : ""
        }`}
      >
        <Image
          src={cover.src}
          alt={cover.zona ? `${stateName(p.estado)}, foto de la zona` : `${p.title}, ${p.city}`}
          fill
          priority={priority}
          sizes={wide ? "(max-width: 1024px) 90vw, 680px" : "(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 320px"}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {cover.zona && (
          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-navy/80 px-2 py-1 text-[0.7rem] font-medium text-white">
            Foto de la zona
          </span>
        )}
      </div>

      <div className={`flex flex-1 flex-col p-4 sm:p-5 ${wide ? "lg:justify-center lg:p-9" : ""}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[0.82rem] font-semibold text-accent-dark">{etiqueta}</span>
          {p.descuentoPct ? (
            <span className="shrink-0 rounded-lg bg-accent px-2.5 py-1 text-[1rem] font-bold leading-none text-white">-{p.descuentoPct}%</span>
          ) : null}
        </div>

        <h3 className={`mt-2 font-semibold leading-snug text-navy ${wide ? "text-[1.12rem] lg:font-display lg:text-[1.9rem] lg:font-bold lg:leading-tight" : "text-[1.12rem]"}`}>{p.title}</h3>
        <p className="mt-1 truncate text-[0.9rem] leading-snug text-ink" title={lugar}>{lugar}</p>
        {wide && p.description ? (
          <p className="mt-4 hidden text-[0.98rem] leading-relaxed text-ink lg:line-clamp-4 lg:block">{p.description}</p>
        ) : null}

        {specs.length > 0 && (
          <dl className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3.5">
            {specs.slice(0, 3).map((s) => (
              <div key={s.title} className="min-w-0">
                <dd className="whitespace-nowrap text-[0.98rem] font-semibold text-navy">{s.label}</dd>
                <dt className="text-[0.8rem] text-ink">{s.title}</dt>
              </div>
            ))}
          </dl>
        )}

        <div className={`mt-auto pt-4 ${wide ? "lg:mt-0" : ""}`}>
          <div className="flex flex-wrap items-baseline gap-x-2.5 border-t border-line pt-3.5">
            <p className="text-[1.4rem] font-bold leading-tight tracking-tight text-navy">{p.categoria === "desarrollo" && p.precioM2 && totalPrice(p) ? "Desde " : ""}{priceLabel(p)}
              {p.moneda === "MXN" && totalPrice(p) ? <span className="ml-1 text-[0.75rem] font-semibold tracking-normal text-ink">MXN</span> : null}
            </p>
          </div>
          {mensual ? (
            <p className="mt-1.5 inline-block rounded-md bg-accent-light px-2 py-1 text-[0.85rem] font-semibold text-accent-dark">
              Desde {formatMoney(Math.round(mensual), p.moneda)} al mes, sin intereses
            </p>
          ) : ahorro && antes ? (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className="rounded-md bg-accent-light px-2 py-1 text-[0.85rem] font-semibold text-accent-dark">
                Ahorras {formatMoney(ahorro, p.moneda)}
              </span>
              <span className="whitespace-nowrap text-[0.92rem] font-medium text-ink">
                Valor estimado <span className="line-through decoration-accent decoration-2">{formatMoney(antes, p.moneda)}</span>
              </span>
            </p>
          ) : null}
          {wide ? (
            <p className="mt-5 hidden lg:block">
              <span className="btn-accent">Ver el desarrollo</span>
            </p>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

/** "Etapa Final (70% - 90% de Avance Legal)" → "etapa final". */
function etapaCorta(t: string) {
  return t.replace(/\s*\(.*$/, "").trim().toLowerCase();
}
