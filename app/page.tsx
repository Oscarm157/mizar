import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, ChevronDown, Mail, MessageCircle, Phone, Search } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import SectionHead from "@/components/site/SectionHead";
import PropertyRail from "@/components/site/PropertyRail";
import Calculadora, { LOTES_VENADOS } from "@/components/site/Calculadora";
import Finder from "@/components/site/Finder";
import EstadosStrips from "@/components/site/EstadosStrips";
import Faq from "@/components/site/Faq";
import LeadForm from "@/components/site/LeadForm";
import { ChatButton } from "@/components/site/HeroActions";
import Reveal from "@/components/Reveal";
import { EditableText } from "@/components/editable/Editable";
import { CATEGORIAS, formatAmount, formatMoney, totalPrice } from "@/components/propiedades/data";
import { CONTACT, telHref } from "@/lib/contact";
import { contentMany } from "@/lib/content";
import { FAQ } from "@/lib/faq";
import {
  getActiveEstados,
  getCategoriaCounts,
  getCategoriaEstadoCounts,
  getFeaturedProperties,
  getPropertyBySlug,
} from "@/lib/properties";

// ISR: el home se sirve como HTML ya renderizado y se refresca cada 5 min.
// Las escrituras del admin lo invalidan al instante.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Mizar Credit | Terrenos con financiamiento y propiedades en todo México",
  description:
    "Lotes en Tijuana con 10% de enganche y hasta 120 meses sin intereses, casas con entrega inmediata y oportunidades en los 32 estados. Asesoría personal, escrituras en orden.",
  alternates: { canonical: "/" },
};

// Los mismos tres compromisos del sitio anterior (el cliente los reconoce).
const PILARES = [
  { title: "Escrituras en orden", text: "Propiedad privada, no ejido. Documentos listos para revisar." },
  { title: "Presencia nacional", text: "Más de 20 ciudades para elegir tu próxima inversión." },
  { title: "Sin anticipos", text: "Nunca te pedimos un pago por adelantado para mostrarte opciones." },
];

const PASOS = [
  {
    title: "Elige tu lote o propiedad",
    text: "Usa la calculadora o pregúntale al asesor qué te conviene según tu presupuesto.",
  },
  {
    title: "Visita y aparta",
    text: "Te mostramos el terreno y el plano. Con el 10% de enganche apartas manzana y número.",
  },
  {
    title: "Paga sin intereses",
    text: "Mensualidades fijas hasta 120 meses, directo con nosotros. Sin bancos ni buró.",
  },
  {
    title: "Escritura a tu nombre",
    text: "Al liquidar firmas escrituras. Tu lote, tu patrimonio.",
  },
];

export default async function Home() {
  const [c, venados, top, estados, catCounts, finderCounts] = await Promise.all([
    contentMany({
      "home.hero.eyebrow": "Nuevo: Los Venados, Tijuana",
      "home.hero.title": "Tu terreno en Tijuana desde 10% de enganche",
      "home.hero.sub":
        "Lotes con escritura y mensualidades fijas, directo con nosotros. Sin bancos, sin buró, sin intereses.",
      "home.identidad":
        "Mizar Credit vende terrenos con financiamiento directo y propiedades con descuento en todo México: casas con entrega inmediata, desarrollos y cesiones de derechos.",
      "home.venados.title": "Los Venados",
      "home.venados.sub":
        "220 lotes a minutos de Rancho Casián y la salida a Tecate. Terreno con escritura, en una zona que está creciendo.",
      "home.finder.title": "¿No sabes por dónde empezar?",
      "home.finder.sub": "Contesta tres preguntas y te decimos cuántas opciones hay para ti.",
      "home.cta.title": "¿Dudas? Te asesoramos sin costo",
      "home.cta.sub": "Déjanos tus datos y un asesor te comparte disponibilidad, plano y la corrida exacta.",
    }),
    getPropertyBySlug("los-venados").catch(() => null),
    getFeaturedProperties(9).catch(() => []),
    getActiveEstados().catch(() => []),
    getCategoriaCounts().catch(() => ({}) as Record<string, number>),
    getCategoriaEstadoCounts().catch(() => ({})),
  ]);

  const v = {
    m2: venados?.terrenoM2 ?? 160,
    precioM2: venados?.precioM2 ?? 250,
    moneda: venados?.moneda ?? ("USD" as const),
    enganchePct: venados?.enganchePct ?? 10,
    plazoMeses: venados?.plazoMeses ?? 120,
  };
  const vTotal = venados ? totalPrice(venados) ?? v.m2 * v.precioM2 : v.m2 * v.precioM2;
  const vEnganche = Math.round((vTotal * v.enganchePct) / 100);
  const vMensual = Math.round((vTotal - vEnganche) / v.plazoMeses);
  const venadosHref = venados ? `/propiedades/${venados.slug}` : "/desarrollos";
  const venadosFoto =
    venados?.image && !venados.image.includes("placeholder") ? venados.image : "/img/estados/baja-california.webp";
  const totalPublicadas = Object.values(catCounts).reduce((a, b) => a + b, 0);
  const topItems = top.filter((p) => p.slug !== "los-venados");
  // En el inicio solo los estados con foto y con inventario anunciado.
  const estadosConFoto = estados.filter((e) => e.image && e.contador > 0);

  const venadosFicha: [string, string][] = [
    ["Lotes", "220, de 160 m² aprox."],
    ["Precio", `${formatMoney(v.precioM2, v.moneda)} por m²`],
    ["Enganche", `${v.enganchePct}% para apartar`],
    ["Plazo", `${v.plazoMeses} meses sin intereses`],
    ["Papeles", "Escritura, no ejido"],
    ["Ubicación", "Rancho Casián, salida a Tecate"],
  ];

  return (
    <>
      <Navbar dark />
      <main>
        {/* ---------- HERO ---------- */}
        <section className="bg-navy text-white">
          <div className="container-x grid gap-8 pb-10 pt-24 sm:pt-28 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-16 lg:pb-16 lg:pt-32">
            <div>
              <Reveal immediate>
                <Link
                  href={venadosHref}
                  className="inline-flex items-center gap-1.5 text-[0.9rem] font-medium text-accent underline-offset-4 hover:underline"
                >
                  <EditableText id="home.hero.eyebrow" value={c["home.hero.eyebrow"]} />
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Reveal>
              <Reveal immediate delay={0.05}>
                <h1 className="mt-4 text-balance font-display text-[2.3rem] font-bold leading-[1.08] tracking-tight sm:text-[3.1rem] lg:text-[3.6rem]">
                  <EditableText id="home.hero.title" value={c["home.hero.title"]} />
                </h1>
              </Reveal>
              <Reveal immediate delay={0.1}>
                <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-white/75 sm:text-[1.1rem]">
                  <EditableText id="home.hero.sub" value={c["home.hero.sub"]} multiline />
                </p>
              </Reveal>
              {/* El gancho del reel: cuánto pagas al mes, a la vista sin scroll. */}
              <Reveal immediate delay={0.12}>
                <p className="mt-6 flex items-baseline gap-2 border-l-4 border-accent pl-4">
                  <span className="font-display text-[2.4rem] font-bold leading-none text-white sm:text-[2.8rem]">
                    {formatAmount(vMensual)}
                  </span>
                  <span className="text-[0.95rem] leading-tight text-white/80">
                    {v.moneda} al mes
                    <br />
                    lote de {v.m2} m², {v.plazoMeses} meses
                  </span>
                </p>
              </Reveal>
              <Reveal immediate delay={0.15}>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <Link href="#calculadora" className="btn-accent justify-center">
                    Calcular mi mensualidad
                  </Link>
                  <Link
                    href="/propiedades"
                    className="inline-flex items-center justify-center gap-1.5 py-2 text-[0.95rem] font-semibold text-white underline-offset-4 hover:underline"
                  >
                    Ver todas las propiedades <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </Reveal>
            </div>

            {/* Ficha de Los Venados: cifras claras en lugar de foto de stock.
                En celular ya están el bloque de $300 y la barra inferior. */}
            <Reveal immediate delay={0.1} className="hidden lg:block">
              <div className="rounded-3xl bg-white p-7 text-navy shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)]">
                <p className="text-[0.9rem] text-ink">Los Venados, Tijuana</p>
                <p className="mt-1 font-display text-[1.5rem] font-bold leading-tight tracking-tight">
                  Lote de {v.m2} m² con escritura
                </p>
                <dl className="mt-5 divide-y divide-line border-y border-line text-[0.95rem]">
                  {[
                    ["Precio total", formatMoney(vTotal, v.moneda)],
                    [`Enganche (${v.enganchePct}%)`, formatMoney(vEnganche, v.moneda)],
                    ["Mensualidad", `${formatMoney(vMensual, v.moneda)} × ${v.plazoMeses}`],
                    ["Intereses", "Ninguno"],
                  ].map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-4 py-3">
                      <dt className="text-ink">{k}</dt>
                      <dd className="font-semibold tabular-nums">{val}</dd>
                    </div>
                  ))}
                </dl>
                <ChatButton prompt="Hola, quiero información de Los Venados" className="btn-primary mt-6 w-full justify-center">
                  <MessageCircle className="h-4 w-4" /> Hablar con un asesor
                </ChatButton>
                <p className="mt-3 text-center text-[0.8rem] text-ink">Oficinas en Tijuana y Aguascalientes</p>
              </div>
            </Reveal>
          </div>

          {/* Franja del sitio anterior: catálogo + tres compromisos */}
          <div className="container-x pb-12 lg:pb-16">
            <div className="border-t border-white/15 pt-8">
              {/* Buscador: aterriza en /propiedades ya filtrado (formulario GET, sin JS) */}
              <p className="font-display text-[1.35rem] font-semibold sm:text-[1.6rem]">
                Busca entre{" "}
                {totalPublicadas > 0 && <span className="text-accent">+{totalPublicadas}</span>} propiedades
              </p>
              <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-white/70">{c["home.identidad"]}</p>
              <form
                action="/propiedades"
                method="get"
                role="search"
                className="mt-4 flex flex-col gap-2 rounded-2xl bg-white p-2 sm:flex-row sm:items-center"
              >
                <label className="relative flex-1">
                  <span className="sr-only">Ciudad, estado o desarrollo</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-ink/60" />
                  <input
                    type="search"
                    name="q"
                    placeholder="Ciudad, estado o desarrollo"
                    className="h-12 w-full rounded-xl bg-transparent pl-10 pr-3 text-[1rem] text-navy placeholder:text-ink/60 focus:outline-none"
                  />
                </label>
                <label className="relative sm:w-56">
                  <span className="sr-only">Qué buscas</span>
                  <select
                    name="cat"
                    defaultValue=""
                    className="h-12 w-full appearance-none rounded-xl bg-surface pl-4 pr-10 text-[0.95rem] font-medium text-navy focus:outline-none"
                  >
                    <option value="">Todo el inventario</option>
                    {CATEGORIAS.filter((cat) => (catCounts as Record<string, number>)[cat.value]).map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink" />
                </label>
                <button type="submit" className="btn-accent h-12 justify-center px-7">
                  Buscar
                </button>
              </form>
              <ul className="mt-8 grid gap-5 sm:grid-cols-3 sm:gap-8">
                {PILARES.map((p) => (
                  <li key={p.title}>
                    <p className="font-semibold">{p.title}</p>
                    <p className="mt-1 text-[0.9rem] leading-relaxed text-white/65">{p.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- LOS VENADOS ---------- */}
        <section id="calculadora" className="scroll-mt-20 py-16 sm:py-24">
          <div className="container-x">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface lg:aspect-[5/4]">
                <Image src={venadosFoto} alt="Tijuana, Baja California" fill sizes="(max-width: 1024px) 100vw, 600px" className="object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[0.8rem] font-semibold text-navy">
                  Tijuana, B.C.
                </span>
              </div>
              <div>
                <p className="text-[0.95rem] font-semibold text-accent">Desarrollo en venta</p>
                <h2 className="mt-1 font-display text-[2.2rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.8rem]">
                  <EditableText id="home.venados.title" value={c["home.venados.title"]} />
                </h2>
                <p className="mt-3 max-w-lg text-[1.02rem] leading-relaxed text-ink">
                  <EditableText id="home.venados.sub" value={c["home.venados.sub"]} multiline />
                </p>
                <dl className="mt-6 divide-y divide-line border-y border-line">
                  {venadosFicha.map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-4 py-3 text-[0.95rem]">
                      <dt className="text-ink">{k}</dt>
                      <dd className="text-right font-semibold text-navy">{val}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-5 text-[0.95rem] text-navy">
                  Ejemplo: lote de {v.m2} m² ={" "}
                  <strong>
                    {formatAmount(vMensual)} {v.moneda} al mes
                  </strong>{" "}
                  con {formatAmount(vEnganche)} de enganche.
                </p>
                <Link href={venadosHref} className="btn-outline mt-6 justify-center">
                  Ver Los Venados
                </Link>
              </div>
            </div>

            <div className="mt-14 sm:mt-20">
              <h3 className="font-display text-[1.5rem] font-bold tracking-tight text-navy sm:text-[1.9rem]">
                Arma tu plan de pagos
              </h3>
              <p className="mb-6 mt-2 text-[0.98rem] text-ink">
                Elige el tipo de lote, el enganche y el plazo. Te mandamos la corrida exacta por WhatsApp.
              </p>
              <Calculadora defaults={{ ...v, plusvaliaPct: venados?.plusvaliaPct ?? 4, titulo: "Los Venados", tipos: LOTES_VENADOS }} />
            </div>
          </div>
        </section>

        {/* ---------- TOP ---------- */}
        {topItems.length > 0 && (
          <section className="bg-surface py-16 sm:py-24">
            <div className="container-x">
              <SectionHead
                title="Propiedades TOP"
                sub="Nuestras mejores opciones a nivel nacional, elegidas por el equipo."
                action={
                  <Link href="/top" className="btn-outline">
                    Ver todas <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
              <PropertyRail items={topItems} />
            </div>
          </section>
        )}

        {/* ---------- ESTADOS ---------- */}
        {estadosConFoto.length > 0 && (
          <section className="py-16 sm:py-24">
            <div className="container-x">
              <SectionHead
                title="Nuestras ubicaciones"
                sub="Elige tu estado y ve el catálogo disponible ahí."
                action={
                  <Link href="/estados" className="btn-outline">
                    Ver los 32 estados <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </div>
            <EstadosStrips estados={estadosConFoto} />
          </section>
        )}

        {/* ---------- CÓMO FUNCIONA ---------- */}
        <section className="bg-surface py-16 sm:py-24">
          <div className="container-x grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <h2 className="font-display text-[1.9rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.4rem]">
                ¿Cómo funciona?
              </h2>
              <p className="mt-3 max-w-md text-[1rem] leading-relaxed text-ink">
                Tratas directo con nosotros, de la visita a las escrituras.
              </p>
              <ol className="mt-8">
                {PASOS.map((p, i) => (
                  <li key={p.title} className="relative flex gap-4 pb-7 last:pb-0">
                    {i < PASOS.length - 1 && (
                      <span aria-hidden className="absolute left-[13px] top-8 h-[calc(100%-2rem)] border-l border-dashed border-navy/25" />
                    )}
                    <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-white">
                      <Check className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[0.78rem] font-medium text-ink">Paso {i + 1}</p>
                      <p className="font-semibold text-navy">{p.title}</p>
                      <p className="mt-1 text-[0.92rem] leading-relaxed text-ink">{p.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Foto + ejemplo de inversión, como en el sitio anterior */}
            <div className="relative mx-auto mb-6 w-full max-w-md lg:max-w-none">
              <div className="relative aspect-[4/5] w-[78%] overflow-hidden rounded-2xl sm:w-[70%]">
                <Image src="/img/marca/casa-muestra.webp" alt="Casa muestra" fill sizes="(max-width: 1024px) 70vw, 400px" className="object-cover" />
              </div>
              <div className="absolute -bottom-6 right-0 w-[68%] rounded-2xl bg-white p-5 shadow-[var(--shadow-card-float)] sm:w-[60%]">
                <p className="text-[0.85rem] font-semibold text-navy">Ejemplo Los Venados</p>
                <dl className="mt-3 space-y-2 text-[0.88rem]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink">Lote de {v.m2} m²</dt>
                    <dd className="font-semibold text-navy">{formatAmount(vTotal)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-ink">Enganche {v.enganchePct}%</dt>
                    <dd className="font-semibold text-navy">{formatAmount(vEnganche)}</dd>
                  </div>
                </dl>
                <p className="mt-3 border-t border-line pt-3 font-display text-[1.7rem] font-bold leading-none text-navy">
                  {formatAmount(vMensual)}
                  <span className="ml-1 text-[0.85rem] font-medium text-ink">{v.moneda}/mes</span>
                </p>
                <p className="mt-2 inline-block rounded-full bg-accent-light px-2.5 py-1 text-[0.75rem] font-semibold text-accent-dark">
                  {v.plazoMeses} meses · 0% intereses
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- FINDER ---------- */}
        <section className="py-16 sm:py-24">
          <div className="container-x grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-12">
            <div>
              <h2 className="font-display text-[1.9rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.4rem]">
                <EditableText id="home.finder.title" value={c["home.finder.title"]} />
              </h2>
              <p className="mt-3 max-w-md text-[1rem] leading-relaxed text-ink">
                <EditableText id="home.finder.sub" value={c["home.finder.sub"]} multiline />
              </p>
            </div>
            <Finder estados={estados.map((e) => ({ slug: e.slug, name: e.name }))} counts={finderCounts} />
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="bg-surface py-16 sm:py-24">
          <div className="container-x max-w-4xl">
            <SectionHead center title="Preguntas frecuentes" />
            <Faq groups={FAQ} initial="terrenos" />
            <p className="mt-8 text-center text-[0.95rem] text-ink">
              ¿No encuentras tu respuesta?{" "}
              <ChatButton className="font-semibold text-accent underline-offset-4 hover:underline">
                Pregúntale al asesor
              </ChatButton>
            </p>
          </div>
        </section>

        {/* ---------- CONTACTO ---------- */}
        <section id="contacto" className="scroll-mt-20 pt-16 sm:py-24">
          <div className="container-x">
            <div className="-mx-5 grid gap-8 bg-navy px-5 py-10 text-white sm:mx-0 sm:gap-10 sm:rounded-3xl sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-14 lg:p-14">
              <div>
                <h2 className="text-balance font-display text-[1.9rem] font-bold leading-tight tracking-tight sm:text-[2.5rem]">
                  <EditableText id="home.cta.title" value={c["home.cta.title"]} />
                </h2>
                <p className="mt-3 max-w-md text-[1rem] leading-relaxed text-white/75">
                  <EditableText id="home.cta.sub" value={c["home.cta.sub"]} multiline />
                </p>
                <ul className="mt-7 space-y-3 text-[1rem]">
                  <li>
                    <a href={telHref()} className="inline-flex items-center gap-3 font-semibold hover:text-accent">
                      <Phone className="h-5 w-5 text-accent" /> {CONTACT.phoneDisplay}
                    </a>
                  </li>
                  <li>
                    <a href={`mailto:${CONTACT.email}`} className="inline-flex items-center gap-3 font-semibold hover:text-accent">
                      <Mail className="h-5 w-5 text-accent" /> {CONTACT.email}
                    </a>
                  </li>
                </ul>
              </div>
              <div className="rounded-2xl bg-white p-4 text-navy sm:p-7">
                <LeadForm interes="Lote con financiamiento" />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
