import type { Metadata } from "next";
import Image from "next/image";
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
  tipoLabel,
  totalPrice,
} from "@/components/propiedades/data";
import { getProperties, getPropertyBySlug, getPropertySlugs } from "@/lib/properties";
import { stateName } from "@/lib/mexicoStates";
import { getContact } from "@/lib/site-contact";
import { SITE } from "@/lib/site";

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
    `${tipoLabel[p.tipo]} en ${place}. ${priceLabel(p)}. ${categoriaInfo[p.categoria].tagline}`;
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
          caption: cover.zona ? `Foto de la zona · las fotos de ${p.title} vienen pronto` : undefined,
        },
      ];

  const specs = [
    p.terrenoM2 && { icon: Ruler, label: "Terreno", value: formatM2(p.terrenoM2)! },
    p.construccionM2 && { icon: HomeIcon, label: "Construcción", value: formatM2(p.construccionM2)! },
    p.recamaras && { icon: BedDouble, label: "Recámaras", value: String(p.recamaras) },
    formatBanos(p.banos) && { icon: Bath, label: "Baños", value: formatBanos(p.banos)! },
    p.estacionamientos && { icon: Car, label: "Cochera", value: String(p.estacionamientos) },
    p.financiamiento && p.precioM2 && { icon: Ruler, label: "Precio por m²", value: formatMoney(p.precioM2, p.moneda) },
    p.financiamiento && p.plazoMeses && { icon: FileText, label: "Plazo", value: `${p.plazoMeses} meses` },
    p.manzana && { icon: MapPin, label: "Manzana / lote", value: [p.manzana, p.lote].filter(Boolean).join(" / ") },
  ].filter(Boolean) as { icon: typeof Ruler; label: string; value: string }[];

  // Lo de financiamiento ya está en la caja de precio y la calculadora.
  const features = (p.features ?? []).filter(
    (x) => !(p.financiamiento && /enganche|años para pagar|mensualidad|meses/i.test(x))
  );

  // Si la ficha trae un enlace de Google Maps con coordenadas, el mapa apunta ahí.
  const coords = p.mapUrl?.match(/(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/)?.slice(1, 3).join(",");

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
              <Gallery gallery={gallery} />

              <div className="mt-6">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-brand-light px-3 py-1 text-[0.75rem] font-semibold text-navy">
                    {cat.short}
                  </span>
                  <span className="rounded-full bg-surface px-3 py-1 text-[0.75rem] font-medium text-ink">
                    {tipoLabel[p.tipo]}
                  </span>
                  {p.financiamiento && (
                    <span className="rounded-full bg-accent-light px-3 py-1 text-[0.75rem] font-semibold text-accent-dark">
                      Financiamiento directo
                    </span>
                  )}
                </div>
                <h1 className="mt-3 text-balance font-display text-[1.8rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.4rem]">
                  {p.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink">
                  <MapPin className="h-4 w-4 shrink-0 text-violet" /> {place}
                </p>
              </div>

              {/* Precio en móvil (en escritorio vive en la columna lateral) */}
              <div className="mt-6 lg:hidden">
                <PriceBox p={p} total={total} mensual={mensual} wa={wa} />
              </div>

              {specs.length > 0 && (
                <dl className="mt-8 grid grid-cols-3 gap-x-3 gap-y-5 border-y border-line py-4 sm:flex sm:gap-0 sm:divide-x sm:divide-line sm:py-0">
                  {specs.map((s) => (
                    <div
                      key={s.label}
                      className="min-w-0 sm:flex-1 sm:px-5 sm:py-4 sm:first:pl-0"
                    >
                      <dt className="flex items-center gap-1.5 text-[0.8rem] text-ink">
                        <s.icon className="hidden h-4 w-4 sm:block" /> <span className="truncate">{s.label}</span>
                      </dt>
                      <dd className="mt-1 text-[1.15rem] font-semibold text-navy">{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {isCesion && <CesionInfo etapa={p.etapaLegal} />}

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
                  <h2 className="text-[1.3rem] font-bold text-navy">Plano de lotificación</h2>
                  <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink">
                    218 lotes en 9 manzanas. La mayoría mide 160 m² (8 × 20 m); también hay lotes de 103 a 645 m².
                  </p>
                  <a
                    href="/docs/los-venados-lotificacion.pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 block overflow-hidden rounded-2xl border border-line bg-white"
                  >
                    <Image
                      src="/img/los-venados/lotificacion.webp"
                      alt="Plano de lotificación de Los Venados, con manzanas y lotes"
                      width={2400}
                      height={1274}
                      sizes="(max-width: 1024px) 100vw, 760px"
                      className="h-auto w-full"
                    />
                  </a>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <a
                      href="/docs/los-venados-lotificacion.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline"
                    >
                      <FileText className="h-4 w-4" /> Abrir el plano en PDF
                    </a>
                    <a href="#calculadora" className="btn-outline">
                      Calcular un lote del plano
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

              {p.videoUrl && (
                <section className="mt-10">
                  <h2 className="text-[1.3rem] font-bold text-navy">Video</h2>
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
                </section>
              )}

              {/* Formulario en móvil: antes del mapa y la calculadora, no al final */}
              <section className="mt-10 lg:hidden">
                <div className="rounded-3xl border border-line bg-white p-5">
                  <p className="mb-3 text-[1.1rem] font-semibold text-navy">Recibe la ficha completa</p>
                  <LeadForm interes={cat.label} propiedad={p.title} propertyId={p.id} />
                </div>
              </section>

              <section className="mt-12">
                <LocationMap
                  title={p.title}
                  query={place}
                  mapQuery={coords ?? `${place}, México`}
                  connectivity={[]}
                />
              </section>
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
                title="Arma tu plan de pagos"
                sub="Elige el tamaño, el enganche y el plazo. Te enviamos la corrida exacta."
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
              <PropertyRail items={others} />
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
}: {
  p: NonNullable<Awaited<ReturnType<typeof getPropertyBySlug>>>;
  total?: number;
  mensual?: number;
  wa: string;
}) {
  return (
    <div className="rounded-3xl bg-navy p-6 text-white">
      {p.valorEstimado && total && p.valorEstimado > total ? (
        <p className="text-[0.85rem] text-white/60">
          Valor estimado <span className="line-through">{formatMoney(p.valorEstimado, p.moneda)}</span>
          {p.descuentoPct ? (
            <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[0.75rem] font-bold text-white no-underline">
              -{p.descuentoPct}%
            </span>
          ) : null}
        </p>
      ) : null}
      <p className="mt-1 font-display text-[2rem] font-bold leading-tight">
        {priceLabel(p)}
        {p.moneda === "MXN" && total ? <span className="ml-1.5 text-[0.85rem] font-semibold text-white/70">MXN</span> : null}
      </p>
      {p.precioM2 && (
        <p className="text-[0.88rem] text-white/70">{formatMoney(p.precioM2, p.moneda)} por m²</p>
      )}
      {mensual && (
        <div className="mt-4 rounded-2xl bg-white/10 p-4">
          <p className="text-[0.8rem] text-white/70">
            {p.enganchePct ?? 10}% de enganche y {p.plazoMeses} mensualidades de
          </p>
          <p className="font-display text-[1.6rem] font-bold text-accent">
            {formatMoney(Math.round(mensual), p.moneda)}
          </p>
          <a href="#calculadora" className="text-[0.82rem] font-semibold text-lavender underline-offset-4 hover:underline">
            Calcular con otros números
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
          <MessageCircle className="h-4 w-4" /> Preguntar al asesor
        </ChatButton>
      </div>
    </div>
  );
}

const ETAPAS = [
  {
    key: "inicial",
    label: "Inicial",
    avance: "10 a 20%",
    espera: "Un juicio que va iniciando tarda en promedio de 24 a 30 meses, según la ciudad.",
  },
  {
    key: "intermedia",
    label: "Intermedia",
    avance: "30 a 60%",
    espera: "Como referencia, un juicio que inicia tarda de 24 a 30 meses y uno avanzado de 10 a 12, según la ciudad.",
  },
  {
    key: "final",
    label: "Final",
    avance: "70 a 90%",
    espera: "Un juicio avanzado tarda en promedio de 10 a 12 meses más, según la ciudad.",
  },
];

/** Qué se compra en una cesión y en qué punto del juicio va. Textos del FAQ del cliente. */
function CesionInfo({ etapa }: { etapa?: string | null }) {
  const t = (etapa ?? "").toLowerCase();
  const actual = ETAPAS.findIndex((e) => t.includes(e.key));
  return (
    <section className="mt-8 rounded-2xl border border-line bg-canvas p-5 sm:p-6">
      <h2 className="text-[1.2rem] font-bold text-navy">Qué estás comprando</h2>
      <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink">
        No compras la casa todavía: compras ante notario los derechos del crédito hipotecario y de adjudicación del
        inmueble. Por eso el precio está por debajo del valor de mercado.
      </p>

      {actual >= 0 ? (
        <div className="mt-5">
          <p className="text-[0.8rem] font-semibold text-ink">Avance del juicio</p>
          <ol className="mt-2 grid grid-cols-3 gap-1.5">
            {ETAPAS.map((e, i) => (
              <li key={e.key} aria-current={i === actual ? "step" : undefined}>
                <span
                  className={`block h-2 rounded-full ${
                    i < actual ? "bg-accent/40" : i === actual ? "bg-accent" : "bg-line"
                  }`}
                />
                <span className={`mt-2 block text-[0.9rem] leading-tight ${i === actual ? "font-bold text-navy" : "text-ink/70"}`}>
                  {e.label}
                </span>
                {i === actual ? (
                  <span className="mt-0.5 block text-[0.78rem] font-semibold text-accent-dark">Esta propiedad</span>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[0.9rem] leading-relaxed text-navy">
            Lleva {ETAPAS[actual].avance} del juicio recorrido. {ETAPAS[actual].espera}
          </p>
        </div>
      ) : etapa ? (
        <p className="mt-4 font-semibold text-navy">{etapa}</p>
      ) : null}

      <dl className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-navy">Solo de contado</dt>
          <dd className="mt-1 text-[0.9rem] leading-relaxed text-ink">
            El inmueble tiene un gravamen, así que no aplica crédito bancario, Infonavit ni Fovissste.
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-navy">No se puede ver por dentro</dt>
          <dd className="mt-1 text-[0.9rem] leading-relaxed text-ink">
            Normalmente sigue habitado por el deudor. Un asesor te explica el expediente y la zona.
          </dd>
        </div>
      </dl>
    </section>
  );
}
