import { mapaDeFicha } from "@/lib/mapa";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Bath,
  BedDouble,
  Car,
  Check,
  ChevronRight,
  FileText,
  Home as HomeIcon,
  MapPin,
  MessageCircle,
  Ruler,
} from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import Gallery, { type GalleryItem } from "@/components/propiedad-detalle/Gallery";
import { coverImage } from "@/lib/cover-image";
import LocationMap from "@/components/propiedad-detalle/LocationMap";
import Calculadora, { LOTES_VENADOS } from "@/components/site/Calculadora";
import LeadForm from "@/components/site/LeadForm";
import PlanoLotes from "@/components/site/PlanoLotes";
import PropertyRail from "@/components/site/PropertyRail";
import SectionHead from "@/components/site/SectionHead";
import { ChatButton } from "@/components/site/HeroActions";
import {
  categoriaInfo,
  formatBanos,
  formatM2,
  formatMoney,
  monthlyPayment,
  priceLabel,
  nombreTipo,
  cuartosLabel,
  totalPrice,
} from "@/components/propiedades/data";
import { getProperties, getPropertyBySlug, getPropertySlugs } from "@/lib/properties";
import { stateName } from "@/lib/mexicoStates";
import { getContact } from "@/lib/site-contact";
import { SITE } from "@/lib/site";
import VerPropiedad from "@/components/analytics/VerPropiedad";

export const revalidate = 300;

export async function generateStaticParams() {
  const slugs = await getPropertySlugs().catch(() => []);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPropertyBySlug(slug).catch(() => null);
  if (!p) return {};
  const place = `${p.city}, ${stateName(p.estado)}`;
  const desc =
    p.description?.slice(0, 155) ??
    `${nombreTipo(p)} en ${place}. ${priceLabel(p)}. ${categoriaInfo[p.categoria].tagline}`;
  return {
    title: `${p.title} · ${place}`,
    description: desc,
    alternates: { canonical: `/propiedades/${p.slug}` },
    openGraph: { images: p.image.startsWith("/") || p.image.startsWith("http") ? [p.image] : undefined },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getPropertyBySlug(slug).catch(() => null);
  if (!p || p.status !== "published") notFound();

  const [related, contact] = await Promise.all([
    getProperties({ categoria: p.categoria, limit: 9 }).catch(() => []),
    getContact(),
  ]);
  const others = related.filter((r) => r.id !== p.id).slice(0, 8);

  const cat = categoriaInfo[p.categoria];
  const estado = stateName(p.estado);
  const place = [p.zona, p.city, estado].filter(Boolean).join(", ");
  const total = totalPrice(p);
  const mensual = monthlyPayment(p);
  const isCesion = p.categoria === "cesion";
  const calcular = p.financiamiento && (p.precioM2 || total);

  const cover = coverImage(p);
  const gallery: GalleryItem[] = p.photos?.length
    ? p.photos.map((ph, i) => ({ src: ph.src, alt: `${p.title}, ${p.city} (foto ${i + 1})`, caption: ph.caption }))
    : [
        {
          src: cover.src,
          alt: cover.zona ? `${stateName(p.estado)}, foto de la zona` : `${p.title}, ${p.city}`,
          caption: cover.zona ? "Foto de referencia de la zona. Próximamente, fotos del desarrollo." : undefined,
        },
      ];

  const specs = [
    p.terrenoM2 && { icon: Ruler, label: "Terreno", value: formatM2(p.terrenoM2)! },
    p.construccionM2 && { icon: HomeIcon, label: "Construcción", value: formatM2(p.construccionM2)! },
    p.recamaras && { icon: BedDouble, label: cuartosLabel(p.tipo).largo, value: String(p.recamaras) },
    formatBanos(p.banos) && { icon: Bath, label: "Baños", value: formatBanos(p.banos)! },
    p.estacionamientos && { icon: Car, label: "Cochera", value: String(p.estacionamientos) },
    p.financiamiento && p.precioM2 && { icon: Ruler, label: "Precio por m²", value: `Desde ${formatMoney(p.precioM2, p.moneda)}` },
    p.financiamiento && p.plazoMeses && { icon: FileText, label: "Plazo", value: `${p.plazoMeses} meses` },
    p.manzana && { icon: MapPin, label: "Manzana / lote", value: [p.manzana, p.lote].filter(Boolean).join(" / ") },
  ].filter(Boolean) as { icon: typeof Ruler; label: string; value: string }[];

  // Lo de financiamiento ya está en la caja de precio y la calculadora.
  const features = (p.features ?? []).filter(
    (x) => !(p.financiamiento && /enganche|años para pagar|mensualidad|meses/i.test(x))
  );

  // Mapa según lo elegido en el CRM: exacto, zona aproximada u oculto.
  const mapa = mapaDeFicha(p, place);

  const wa = contact.wa(`Hola, me interesa "${p.title}" (${SITE.url}/propiedades/${p.slug})`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    url: `${SITE.url}/propiedades/${p.slug}`,
    image: gallery.map((g) => (g.src.startsWith("http") ? g.src : `${SITE.url}${g.src}`)),
    address: { "@type": "PostalAddress", addressLocality: p.city, addressRegion: estado, addressCountry: "MX" },
    ...(total ? { offers: { "@type": "Offer", price: total, priceCurrency: p.moneda } } : {}),
  };

  return (
    <>
      <Navbar />
      <main className="pt-16 lg:pt-[4.5rem]" data-chat-context={p.title}>
        <VerPropiedad slug={p.slug} titulo={p.title} categoria={p.categoria} precio={p.precio} moneda={p.moneda} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="container-x">
          <nav aria-label="Migas" className="flex flex-wrap items-center gap-1 py-4 text-[0.8rem] text-ink">
            <Link href="/" className="hover:text-navy">
              Inicio
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href={cat.href} className="hover:text-navy">
              {cat.label}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="line-clamp-1 text-navy">{p.title}</span>
          </nav>

          <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
            {/* ---------- Columna principal ---------- */}
            <div className="min-w-0">
              {/* Lo básico (qué es, dónde y medidas) va arriba de la foto para verse sin bajar */}
              <div>
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand-light px-3 py-1 text-[0.75rem] font-semibold text-navy">
                    {cat.short}
                  </span>
                  <span className="rounded-full bg-surface px-3 py-1 text-[0.75rem] font-medium text-ink">
                    {nombreTipo(p)}
                  </span>
                  {p.financiamiento && (
                    <span className="rounded-full bg-accent-light px-3 py-1 text-[0.75rem] font-semibold text-accent-dark">
                      Financiamiento directo
                    </span>
                  )}
                </div>
                <h1 className="mt-2.5 text-balance font-display text-[1.7rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.1rem]">
                  {p.title}
                </h1>
                <p className="mt-1.5 flex items-center gap-1.5 text-ink">
                  <MapPin className="h-4 w-4 shrink-0 text-violet" /> {place}
                </p>
                {/* Celular: el precio se ve sin bajar; el detalle y los botones van después de la foto. */}
                <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 lg:hidden">
                  <span className="font-display text-[1.65rem] font-bold leading-none tracking-tight text-navy">
                    {priceLabel(p)}
                    {p.moneda === "MXN" && total ? <span className="ml-1 text-[0.8rem] font-semibold tracking-normal text-ink">MXN</span> : null}
                  </span>
                  {p.descuentoPct ? (
                    <span className="rounded-lg bg-accent px-2.5 py-1 text-[0.95rem] font-bold leading-none text-white">-{p.descuentoPct}%</span>
                  ) : null}
                  {mensual ? (
                    <span className="rounded-md bg-accent-light px-2 py-1 text-[0.88rem] font-semibold text-accent-dark">
                      {formatMoney(Math.round(mensual), p.moneda)} al mes
                    </span>
                  ) : null}
                </p>
              </div>

              {specs.length > 0 && (
                <dl className="mt-3.5 grid grid-cols-3 gap-x-3 gap-y-2.5 border-y-2 border-line py-2.5 sm:mt-4 sm:flex sm:gap-0 sm:divide-x sm:divide-line sm:py-0">
                  {specs.map((s) => (
                    <div
                      key={s.label}
                      className="min-w-0 sm:flex-1 sm:px-5 sm:py-3 sm:first:pl-0"
                    >
                      <dt className="flex items-center gap-1.5 text-[0.8rem] text-ink">
                        <s.icon className="hidden h-4 w-4 sm:block" /> <span className="truncate">{s.label}</span>
                      </dt>
                      <dd className="text-[1.05rem] font-semibold text-navy sm:mt-1 sm:text-[1.15rem]">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-5">
                <Gallery gallery={gallery} />
              </div>

              {/* Precio en móvil (en escritorio vive en la columna lateral) */}
              <div className="mt-6 lg:hidden">
                <PriceBox p={p} total={total} mensual={mensual} wa={wa} compact />
              </div>


              <TipoOperacion
                categoria={p.categoria}
                etapa={p.etapaLegal}
                enganchePct={p.enganchePct}
                plazoMeses={p.plazoMeses}
              />

              {isCesion && (
                <CesionInfo
                  etapa={p.etapaLegal}
                  descuentoPct={p.descuentoPct}
                  ahorro={p.valorEstimado && total && p.valorEstimado > total ? formatMoney(p.valorEstimado - total, p.moneda) : undefined}
                />
              )}

              {p.description && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Descripción</h2>
                  <div className="mt-3 space-y-3 text-[1rem] leading-relaxed text-ink">
                    {p.description.split(/\n{2,}/).map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </section>
              )}

              {features.length > 0 && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Lo que incluye</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5 text-navy">
                        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {p.slug === "los-venados" && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Tu terreno en 4 etapas</h2>
                  <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                    {[
                      ["Apartado", "Con $1,000 pesos", "Separas el lote que elegiste mientras reúnes el enganche."],
                      ["Enganche", "10% del precio", "En un lote de 160 m² son 4,000 USD."],
                      ["Financiamiento", "Hasta 120 meses", "Mensualidades fijas, sin intereses y sin banco."],
                      ["Liquidación", "Escrituras tu terreno", "Al terminar de pagar, el lote se escritura a tu nombre."],
                    ].map(([etapa, dato, nota], i) => (
                      <li key={etapa} className="flex gap-3.5 rounded-2xl border-2 border-line bg-white px-4 py-4">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-navy font-display text-[1rem] font-bold text-white">{i + 1}</span>
                        <div>
                          <p className="text-[0.9rem] font-semibold text-ink">{etapa}</p>
                          <p className="font-display text-[1.15rem] font-bold leading-tight text-accent-dark">{dato}</p>
                          <p className="mt-1 text-[0.92rem] leading-snug text-ink">{nota}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {p.slug === "los-venados" && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Plano de lotificación</h2>
                  <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink">
                    218 lotes en 9 manzanas. La mayoría mide 160 m² (8 × 20 m); también hay lotes de 103 a 645 m².
                  </p>
                  <div className="mt-4">
                    <PlanoLotes />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href="/docs/los-venados-lotificacion.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline"
                    >
                      <FileText className="h-4 w-4" /> Abrir el plano en PDF
                    </a>
                  </div>
                </section>
              )}

              {p.brochureUrl && (
                <a
                  href={p.brochureUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline mt-8"
                >
                  <FileText className="h-4 w-4" /> {p.brochureName || "Descargar ficha"}
                </a>
              )}

              {p.slug === "los-venados" && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Los Venados en video</h2>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-ink">
                    Una presentación y dos tomas del terreno durante los trabajos de nivelación.
                  </p>
                  {/* Una sola fila a la misma altura; en celular se desliza */}
                  <div className="no-scrollbar -mx-5 mt-4 flex gap-3 overflow-x-auto px-5 sm:mx-0 sm:gap-4 sm:px-0">
                    {[
                      { src: p.videoUrl ?? "/video/los-venados.mp4", ratio: "aspect-[9/16]", label: "Presentación", dur: "0:37" },
                      { src: "/video/los-venados-terreno-1.mp4", ratio: "aspect-[3/4] sm:aspect-auto", label: "Vista del terreno", dur: "0:11", grow: true },
                      { src: "/video/los-venados-terreno-2.mp4", ratio: "aspect-[9/16]", label: "Recorrido a pie", dur: "0:29" },
                    ].map((v) => (
                      <figure key={v.src} className={`shrink-0 ${v.grow ? "sm:min-w-0 sm:flex-1" : ""}`}>
                        <video
                          src={v.src}
                          poster={v.src.replace(/\.(mp4|webm)$/i, ".jpg")}
                          controls
                          playsInline
                          preload="none"
                          aria-label={v.label}
                          className={`h-[340px] rounded-2xl border-2 border-line bg-black object-cover sm:h-[400px] ${v.ratio} ${v.grow ? "sm:w-full" : ""}`}
                        />
                        <figcaption className="mt-2 text-[0.9rem] font-semibold text-navy">
                          {v.label} <span className="font-normal text-ink">· {v.dur}</span>
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border-2 border-line bg-white px-4 py-3.5">
                    <p className="text-[0.95rem] leading-snug text-ink">
                      <span className="font-semibold text-navy">Blvd. 2000, salida a Tecate</span>
                      <span className="max-sm:block"><span className="max-sm:hidden"> · </span>A 15 min de Plaza Sendero</span>
                    </p>
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary justify-center max-sm:w-full">
                      Pedir informes por WhatsApp
                    </a>
                  </div>
                </section>
              )}

              {p.videoUrl && p.slug !== "los-venados" && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Recorrido en video</h2>
                  {/\.(mp4|webm)$/i.test(p.videoUrl) ? (
                    <div className="mt-4 grid gap-5 sm:grid-cols-[240px_1fr] sm:items-center sm:gap-8">
                      <video
                        src={p.videoUrl}
                        poster={p.videoUrl.replace(/\.(mp4|webm)$/i, ".jpg")}
                        controls
                        playsInline
                        preload="none"
                        className="mx-auto aspect-[9/16] w-full max-w-[240px] rounded-2xl border-2 border-line bg-black object-cover"
                      />
                      <div>
                        <p className="text-[1.15rem] font-bold leading-tight text-navy">Conoce {p.title} en menos de un minuto</p>
                        <ul className="mt-3 divide-y-2 divide-line border-y-2 border-line text-[0.98rem]">
                          {[
                            ["Dónde está", place],
                            p.terrenoM2 ? ["Tamaño del lote", `${p.terrenoM2} m²`] : null,
                            mensual ? ["Forma de pago", `${p.enganchePct ?? 10}% de enganche y ${p.plazoMeses} mensualidades`] : null,
                          ]
                            .filter((x): x is string[] => Boolean(x))
                            .map(([k, v]) => (
                              <li key={k} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-2.5">
                                <span className="text-ink">{k}</span>
                                <span className="font-semibold text-navy">{v}</span>
                              </li>
                            ))}
                        </ul>
                        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 justify-center max-sm:w-full">
                          Pedir informes por WhatsApp
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 aspect-video overflow-hidden rounded-2xl bg-surface">
                      <iframe
                        src={p.videoUrl}
                        title={`Video de ${p.title}`}
                        className="h-full w-full"
                        loading="lazy"
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Formulario en móvil: antes del mapa y la calculadora, no al final */}
              <section className="mt-10 lg:hidden">
                <div className="rounded-3xl border border-line bg-white p-5">
                  <p className="mb-3 text-[1.1rem] font-semibold text-navy">Recibe la ficha completa</p>
                  <LeadForm interes={cat.label} propiedad={p.title} propertyId={p.id} />
                </div>
              </section>

              {mapa.mode !== "oculto" && (
                <section className="mt-12">
                  <LocationMap title={p.title} query={place} mapa={mapa} />
                </section>
              )}
            </div>

            {/* ---------- Columna lateral (escritorio) ---------- */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-4">
                <PriceBox p={p} total={total} mensual={mensual} wa={wa} />
                <div className="rounded-3xl border border-line bg-white p-5">
                  <p className="mb-3 font-semibold text-navy">Recibe la ficha completa</p>
                  <LeadForm compact interes={cat.label} propiedad={p.title} propertyId={p.id} />
                </div>
              </div>
            </aside>
          </div>
        </div>

        {calcular && (
          <section id="calculadora" className="mt-14 scroll-mt-20 bg-canvas py-14 sm:py-20">
            <div className="container-x">
              <SectionHead
                eyebrow="Calculadora"
                title="Calcula tu plan de pagos"
                sub="Elige el tamaño, el enganche y el plazo. Te enviamos el plan de pagos exacto."
              />
              <Calculadora
                defaults={{
                  m2: p.terrenoM2 ?? 160,
                  precioM2: p.precioM2 ?? (total && p.terrenoM2 ? Math.round(total / p.terrenoM2) : 250),
                  moneda: p.moneda,
                  enganchePct: p.enganchePct ?? 10,
                  plazoMeses: p.plazoMeses ?? 120,
                  plusvaliaPct: p.plusvaliaPct ?? 4,
                  titulo: p.title,
                  tipos: p.slug === "los-venados" ? LOTES_VENADOS : undefined,
                  precioFijo: p.precioM2 ? undefined : total,
                }}
              />
            </div>
          </section>
        )}

        {others.length > 0 && (
          <section className="py-14 sm:py-20">
            <div className="container-x">
              <SectionHead
                eyebrow="También te puede interesar"
                title={`Más ${cat.label.toLowerCase()}`}
                action={
                  <Link href={cat.href} className="btn-outline">
                    Ver todas
                  </Link>
                }
              />
              <PropertyRail items={others} sortable />
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

function PriceBox({
  p,
  total,
  mensual,
  wa,
  compact = false,
}: {
  p: NonNullable<Awaited<ReturnType<typeof getPropertyBySlug>>>;
  total?: number;
  mensual?: number;
  wa: string;
  /** Celular: el precio ya se mostró arriba; aquí solo va lo que falta. */
  compact?: boolean;
}) {
  const ahorro = p.valorEstimado && total && p.valorEstimado > total ? p.valorEstimado - total : 0;
  // Desarrollo por lotes: el precio mostrado es el del lote tipo, no un precio único.
  const desde = Boolean(p.precioM2 && p.terrenoM2 && !ahorro);
  const sinPrecio = compact && !ahorro && Boolean(mensual);
  return (
    <div className="rounded-3xl bg-navy p-6 text-white">
      {ahorro ? (
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.85rem] font-medium text-white/75">Valor estimado</p>
            <p className="text-[1.35rem] font-semibold leading-tight text-white/85 line-through decoration-accent decoration-2">
              {formatMoney(p.valorEstimado!, p.moneda)}
            </p>
          </div>
          {p.descuentoPct ? (
            <span className="shrink-0 rounded-xl bg-accent px-3 py-1.5 font-display text-[1.5rem] font-bold leading-none text-white">
              -{p.descuentoPct}%
            </span>
          ) : null}
        </div>
      ) : null}
      {desde && !sinPrecio ? <p className="text-[0.85rem] font-medium text-white/75">Desde</p> : null}
      <p className={`${sinPrecio ? "hidden " : ""}font-display text-[2.2rem] font-bold leading-tight ${ahorro ? "mt-3" : ""}`}>
        {priceLabel(p)}
        {p.moneda === "MXN" && total ? <span className="ml-1.5 text-[0.85rem] font-semibold text-white/70">MXN</span> : null}
      </p>
      {ahorro ? (
        <p className="mt-2 rounded-xl bg-white px-3.5 py-2.5 text-[1rem] font-bold text-accent-dark">
          Ahorras {formatMoney(ahorro, p.moneda)}
          <span className="font-medium text-navy"> contra su valor estimado</span>
        </p>
      ) : null}
      {p.precioM2 && !sinPrecio && (
        <p className="text-[0.88rem] text-white/70">
          {desde ? `Lote de ${p.terrenoM2} m² a ` : ""}
          {formatMoney(p.precioM2, p.moneda)} por m²
        </p>
      )}
      {mensual && (
        <div className={`${sinPrecio ? "" : "mt-4 "}rounded-2xl bg-white/10 p-4`}>
          <p className="text-[0.8rem] text-white/70">
            {p.enganchePct ?? 10}% de enganche y {p.plazoMeses} mensualidades de
          </p>
          <p className="font-display text-[1.6rem] font-bold text-accent">
            {formatMoney(Math.round(mensual), p.moneda)}
          </p>
          <a href="#calculadora" className="text-[0.82rem] font-semibold text-lavender underline-offset-4 hover:underline">
            Modificar el cálculo
          </a>
        </div>
      )}
      <div className="mt-5 grid gap-2.5">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-accent w-full">
          Escribir por WhatsApp
        </a>
        <ChatButton
          prompt={`Quiero más información de ${p.title}`}
          className="btn w-full text-white ring-1 ring-white/40 hover:bg-white hover:text-navy"
        >
          <MessageCircle className="h-4 w-4" /> Consultar a Mariana
        </ChatButton>
      </div>
    </div>
  );
}

const ETAPAS = [
  {
    key: "inicial",
    label: "Inicial",
    titulo: "Etapa inicial: el mayor descuento",
    texto: "La compra se realiza al inicio del proceso, por eso el precio es el más bajo. En promedio la adjudicación tarda de 24 a 30 meses, según la ciudad.",
  },
  {
    key: "intermedia",
    label: "Intermedia",
    titulo: "Etapa intermedia: descuento medio y proceso avanzado",
    texto: "Parte del proceso ya está recorrida. Como referencia, uno que inicia tarda de 24 a 30 meses y uno avanzado de 10 a 12, según la ciudad.",
  },
  {
    key: "final",
    label: "Final",
    titulo: "Etapa final: próxima a la adjudicación",
    texto: "La mayor parte del proceso ya está recorrida. En promedio faltan de 10 a 12 meses, según la ciudad.",
  },
];

type Operacion = { nombre: string; que: string; datos: { t: string; d: string }[] };

/** Qué tipo de compra es, en palabras simples: mucha gente nunca ha oído "cesión" o "sin posesión". */
function operacionDe(
  categoria: string,
  etapa?: string | null,
  enganchePct?: number | null,
  plazoMeses?: number | null,
): Operacion | null {
  const e = (etapa ?? "").toLowerCase();
  if (e.includes("sin posesi")) {
    return {
      nombre: "Compra-venta sin posesión",
      que: "Compras la propiedad y queda a tu nombre, pero todavía está ocupada. La recibes físicamente después, cuando se recupera la posesión.",
      datos: [
        { t: "Cómo se paga", d: "De contado." },
        { t: "Cuándo la recibes", d: "Depende del caso. Un asesor te indica el tiempo estimado antes de que decidas." },
        { t: "Visita", d: "Solo por fuera: el interior no se puede ver." },
      ],
    };
  }
  if (e.includes("con posesi") || categoria === "entrega-inmediata") {
    return {
      nombre: "Compra-venta con posesión",
      que: "Una compra-venta tradicional: se formaliza ante notario, la propiedad queda a tu nombre y se entrega desocupada.",
      datos: [
        { t: "Cuándo la recibes", d: "Al concluir el trámite de compra-venta ante notario. Tu asesor te indica el tiempo estimado." },
        { t: "Visita", d: "Sí, puedes conocerla por dentro con un asesor." },
      ],
    };
  }
  if (categoria === "cesion") {
    return {
      nombre: "Cesión de derechos",
      que: "No compras la casa directamente: compras ante notario los derechos del crédito hipotecario que el banco tiene sobre ella. Cuando termina el juicio, la propiedad se te adjudica.",
      datos: [
        { t: "Cómo se paga", d: "De contado. No aplica crédito bancario, Infonavit ni Fovissste." },
        { t: "Cuándo la recibes", d: "Al terminar el juicio: de 10 a 30 meses según la etapa en la que va." },
        { t: "Visita", d: "Solo por fuera: el interior no se puede ver." },
      ],
    };
  }
  if (categoria === "desarrollo" && plazoMeses) {
    return {
      nombre: "Lote a mensualidades",
      que: "Compras tu terreno directo con Mizar: das un enganche y el resto lo pagas en mensualidades fijas.",
      datos: [
        { t: "Cómo se paga", d: `${enganchePct ?? 10}% de enganche y ${plazoMeses} mensualidades.` },
        { t: "Financiamiento", d: "Directo con Mizar, sin banco y sin intereses." },
        { t: "Visita", d: "Sí, puedes conocer el terreno con un asesor." },
      ],
    };
  }
  return null;
}

function TipoOperacion(props: { categoria: string; etapa?: string | null; enganchePct?: number | null; plazoMeses?: number | null }) {
  const op = operacionDe(props.categoria, props.etapa, props.enganchePct, props.plazoMeses);
  if (!op) return null;
  return (
    <section className="mt-8 rounded-2xl border-2 border-line bg-white px-5 py-5 sm:px-6">
      <p className="text-[0.78rem] font-semibold uppercase tracking-[0.14em] text-accent-dark">Tipo de operación</p>
      <h2 className="mt-1 text-[1.3rem] font-bold text-navy">{op.nombre}</h2>
      <p className="mt-1.5 max-w-2xl text-[0.98rem] leading-relaxed text-ink">{op.que}</p>
      <dl className="mt-4 grid gap-4 border-t-2 border-line pt-4 sm:grid-cols-3">
        {op.datos.map((d) => (
          <div key={d.t}>
            <dt className="font-semibold text-navy">{d.t}</dt>
            <dd className="mt-1 text-[0.9rem] leading-relaxed text-ink">{d.d}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Cómo funciona una cesión, en tono de oportunidad pero sin esconder nada. Textos del FAQ del cliente. */
function CesionInfo({ etapa, descuentoPct, ahorro }: { etapa?: string | null; descuentoPct?: number | null; ahorro?: string }) {
  const t = (etapa ?? "").toLowerCase();
  const actual = ETAPAS.findIndex((e) => t.includes(e.key));
  return (
    <section className="mt-8 overflow-hidden rounded-2xl border-2 border-line bg-white">
      <div className="bg-navy px-5 py-5 text-white sm:px-6">
        <h2 className="font-display text-[1.35rem] font-bold leading-tight">
          {descuentoPct ? `Por qué cuesta ${descuentoPct}% menos` : "Por qué cuesta menos"}
        </h2>
        <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-white/80">
          {t.includes("sin posesi")
            ? "La propiedad sigue ocupada: la compras a tu nombre y la recibes cuando se recupera la posesión. Por esa espera pagas menos que su valor de mercado"
            : "Compras ante notario los derechos del crédito hipotecario y de adjudicación de esta propiedad. Como entras antes de que termine el proceso legal, pagas menos que su valor de mercado"}
          {ahorro ? (
            <>
              : <strong className="text-accent">{ahorro} de ahorro</strong>.
            </>
          ) : (
            "."
          )}
        </p>
      </div>

      {actual >= 0 && (
        <div className="px-5 py-5 sm:px-6">
          <div>
            <p className="text-[0.85rem] font-semibold text-ink">Avance del proceso legal</p>
            <ol className="mt-2 grid grid-cols-3 gap-1.5">
              {ETAPAS.map((e, i) => (
                <li key={e.key} aria-current={i === actual ? "step" : undefined}>
                  <span
                    className={`block h-2.5 rounded-full ${
                      i < actual ? "bg-accent/40" : i === actual ? "bg-accent" : "bg-line"
                    }`}
                  />
                  <span className={`mt-2 block text-[0.9rem] leading-tight ${i === actual ? "font-bold text-navy" : "text-ink/70"}`}>
                    {e.label}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 font-semibold text-navy">{ETAPAS[actual].titulo}</p>
            <p className="mt-1 text-[0.92rem] leading-relaxed text-ink">{ETAPAS[actual].texto}</p>
          </div>
        </div>
      )}
    </section>
  );
}
