import { Navigation, ExternalLink, MapPin } from "lucide-react";

export default function LocationMap({
  connectivity,
  title,
  query,
  mapQuery,
}: {
  connectivity: string[];
  title: string;
  query: string;
  /** Query completa (con ciudad/estado) para geocodificar sin ambigüedad; si no se pasa, usa `query`. */
  mapQuery?: string;
}) {
  const q = mapQuery ?? query;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  const embedSrc = `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed&z=14`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr] lg:gap-8">
      {/* Texto + conectividad */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-navy">
          Ubicación
        </h2>
        <p className="mt-3 flex items-center gap-2 text-[0.92rem] leading-relaxed text-ink">
          <MapPin className="h-4 w-4 shrink-0 text-brand" />
          {query}
        </p>

        {connectivity.length > 0 && (
          <ul className="mt-5 space-y-3">
            {connectivity.map((c) => (
              <li
                key={c}
                className="flex items-start gap-2.5 text-[0.9rem] text-navy"
              >
                <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                {c}
              </li>
            ))}
          </ul>
        )}

        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-brand transition-colors hover:border-brand/40"
        >
          Ver en Google Maps
          <ExternalLink className="h-4 w-4" />
        </a>

        <p className="mt-3 text-[0.75rem] text-ink/60">
          {title}
        </p>
      </div>

      {/* Mapa embed */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface lg:aspect-auto aspect-[16/10]">
        <iframe
          src={embedSrc}
          title={`Mapa de ubicación: ${title}`}
          className="h-full w-full min-h-[280px]"
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups"
          referrerPolicy="no-referrer-when-downgrade"
          style={{ border: 0 }}
        />
      </div>
    </div>
  );
}
