import { ExternalLink, MapPin } from "lucide-react";
import { MAP_HEIGHT_PX, type MapaFicha } from "@/lib/mapa";

export default function LocationMap({
  title,
  query,
  mapa,
}: {
  title: string;
  /** Texto visible: colonia, ciudad y estado. */
  query: string;
  mapa: Exclude<MapaFicha, { mode: "oculto" }>;
}) {
  const zona = mapa.mode === "zona";
  const q = mapa.mode === "exacto" ? mapa.query : `${query}, México`;
  const embedSrc =
    zona && mapa.center
      ? `https://maps.google.com/maps?ll=${mapa.center.lat},${mapa.center.lng}&z=${mapa.zoom}&output=embed`
      : `https://maps.google.com/maps?q=${encodeURIComponent(q)}&output=embed&z=${zona ? 12 : 14}`;
  const km = zona ? mapa.radiusM / 1000 : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr] lg:gap-8">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-navy">{zona ? "Zona aproximada" : "Ubicación"}</h2>
        <p className="mt-3 flex items-center gap-2 text-[0.92rem] leading-relaxed text-ink">
          <MapPin className="h-4 w-4 shrink-0 text-brand" />
          {query}
        </p>

        {zona ? (
          <p className="mt-4 rounded-xl border-2 border-line bg-surface px-4 py-3 text-[0.9rem] leading-relaxed text-ink">
            <strong className="text-navy">La dirección exacta no se publica.</strong>{" "}
            {mapa.center
              ? `La propiedad está dentro del círculo, en un radio de ${km} km. Un asesor te orienta sobre la zona.`
              : "Un asesor te orienta sobre la zona donde está la propiedad."}
          </p>
        ) : (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-navy transition-colors hover:border-brand/40"
          >
            Ver en Google Maps
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </div>

      <div
        className="relative overflow-hidden rounded-2xl border-2 border-line bg-surface"
        style={{ height: MAP_HEIGHT_PX }}
      >
        <iframe
          src={embedSrc}
          title={`Mapa de ${zona ? "la zona" : "ubicación"}: ${title}`}
          // En zona aproximada el mapa queda fijo: si se pudiera mover, el círculo dejaría de coincidir.
          className={`h-full w-full ${zona && mapa.center ? "pointer-events-none" : ""}`}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups"
          referrerPolicy="no-referrer-when-downgrade"
          style={{ border: 0 }}
          tabIndex={zona && mapa.center ? -1 : undefined}
        />
        {zona && mapa.center && (
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-accent bg-accent/20"
              style={{ width: mapa.circlePx, height: mapa.circlePx }}
            />
            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-navy px-3 py-1.5 text-[0.78rem] font-semibold text-white">
              Zona aproximada · radio de {km} km
            </span>
          </>
        )}
      </div>
    </div>
  );
}
