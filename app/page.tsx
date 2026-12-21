import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check, ChevronDown, Mail, MapPin, Phone, Search } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import SectionHead from "@/components/site/SectionHead";
import PropertyRail from "@/components/site/PropertyRail";
import LineasMizar from "@/components/site/QueEsMizar";
import HeroSlider from "@/components/site/HeroSlider";
import Calculadora, { LOTES_VENADOS } from "@/components/site/Calculadora";
import EstadosStrips from "@/components/site/EstadosStrips";
import Faq from "@/components/site/Faq";
import Aliados from "@/components/site/Aliados";
import InfoTip from "@/components/site/InfoTip";
import VideoButton from "@/components/site/VideoButton";
import LeadForm from "@/components/site/LeadForm";
import { ChatButton } from "@/components/site/HeroActions";
import { EditableText } from "@/components/editable/Editable";
import { CATEGORIAS, formatAmount, formatMoney, totalPrice } from "@/components/propiedades/data";
import { CONTACT, telHref } from "@/lib/contact";
import { contentMany } from "@/lib/content";
import { FAQ } from "@/lib/faq";
import {
  getActiveEstados,
  getCategoriaCounts,
  getFeaturedProperties,
  getPropertyBySlug,
} from "@/lib/properties";

// ISR: el home se sirve como HTML ya renderizado y se refresca cada 5 min.
// Las escrituras del admin lo invalidan al instante.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Mizar Credit | Terrenos con financiamiento y propiedades en todo México",
  description:
    "Lotes en Tijuana con 10% de enganche y hasta 120 meses sin intereses, casas con entrega inmediata y propiedades en varios estados del país. Asesoría personal, escrituras en orden.",
  alternates: { canonical: "/" },
};

// Los mismos tres compromisos del sitio anterior (el cliente los reconoce).
const PILARES = [
  { title: "Escrituras en orden", text: "Propiedad privada, no ejido. Documentos listos para revisar." },
  { title: "Presencia nacional", text: "Más de 20 ciudades para elegir tu próxima inversión." },
  { title: "Sin pagos por adelantado", text: "Ver opciones y revisar un expediente no te cuesta nada." },
];

export default async function Home() {
  const [c, venados, top, estados, catCounts] = await Promise.all([
    contentMany({
      "home.hero.eyebrow": "Nuevo: Los Venados, Tijuana",
      "home.hero.title": "Tu terreno en Tijuana desde 10% de enganche",
      "home.hero.sub":
        "Lotes con escritura y mensualidades fijas, directo con nosotros. Sin bancos, sin buró, sin intereses.",
      "home.identidad":
        "Mizar Credit vende terrenos con financiamiento directo y propiedades con descuento en todo México: casas con entrega inmediata, desarrollos y cesiones de derechos.",
      "home.venados.title": "Los Venados",
      "home.venados.sub":
        "218 lotes sobre el Blvd. 2000, por la salida a Tecate. Terreno con escritura, en una zona que está creciendo.",
      "home.finder.title": "¿No sabes por dónde empezar?",
      "home.finder.sub": "Contesta tres preguntas y te decimos cuántas opciones hay para ti.",
      "home.cta.title": "¿Dudas? Te asesoramos sin costo",
      "home.cta.sub": "Déjanos tus datos y un asesor te comparte disponibilidad, plano y el plan de pagos exacto.",
    }),
    getPropertyBySlug("los-venados").catch(() => null),
    getFeaturedProperties(9).catch(() => []),
    getActiveEstados().catch(() => []),
    getCategoriaCounts().catch(() => ({}) as Record<string, number>),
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
  const estadosConFoto = estados.filter((e) => e.image && e.contador > 0).sort((a, b) => b.contador - a.contador);

  const venadosFicha: [string, string][] = [
    ["Lotes", "218, la mayoría de 160 m²"],
    ["Precio", `Desde ${formatMoney(v.precioM2, v.moneda)} por m²`],
    ["Mensualidad", "Desde $300 USD"],
    ["Enganche", `${v.enganchePct}% para apartar`],
    ["Plazo", `${v.plazoMeses} meses sin intereses`],
    ["Situación legal", "Con escritura, no es ejido"],
  ];

  return (
    <>
      <Navbar dark />
      <main>
        {/* ---------- HERO: tres láminas ---------- */}
        <section className="bg-navy text-white">
          <HeroSlider
            labels={["Nosotros", "Propiedades", "Desarrollo Los Venados"]}
            footer={
              <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.85rem] text-white/85 lg:gap-x-6 lg:text-[0.9rem]">
                {PILARES.map((p) => (
                  <li key={p.title} className="flex items-center gap-1.5 whitespace-nowrap">
                    <Check className="h-4 w-4 shrink-0 text-accent" /> {p.title}
                  </li>
                ))}
              </ul>
            }
          >
            {/* 1. Quiénes somos y qué hacemos */}
            <div className="container-x grid h-full content-start gap-6 pb-8 pt-7 sm:content-normal sm:gap-7 sm:pt-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pb-12 lg:pt-36">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[1.05rem] font-semibold text-accent sm:text-[1.25rem]">Más de 15 años vendiendo propiedades en todo México</p>
                <h1 className="mt-4 text-balance font-display text-[1.95rem] font-bold leading-[1.1] tracking-tight sm:text-[2.4rem] lg:text-[2.6rem]">
                  Tu terreno, casa o inversión, en un solo lugar
                </h1>
                <p className="mt-4 hidden max-w-xl sm:block text-[1.02rem] leading-relaxed text-white/75 sm:text-[1.1rem]">
                  Contamos con varias formas de comprar: puedes apartar tu lote con 10% de enganche,
                  estrenar casa sin esperar obra o invertir en cesiones de derechos a precio de remate.
                </p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <Link href="/propiedades" className="btn-accent justify-center">
                    Ver propiedades
                  </Link>
                  <ChatButton className="inline-flex cursor-pointer items-center justify-center gap-1.5 py-2 text-[0.95rem] font-semibold text-white underline-offset-4 hover:underline">
                    Pregúntale a Mariana <ArrowRight className="h-4 w-4" />
                  </ChatButton>
                </div>
                <p className="mt-5 border-l-4 border-accent pl-3 text-[0.95rem] font-semibold leading-snug sm:hidden">
                  +20 ciudades · oficinas en Tijuana y Aguascalientes
                </p>
                <dl className="mt-7 hidden max-w-lg grid-cols-3 gap-4 sm:grid border-l-4 border-accent pl-4">
                  {[
                    ["+15", "años de experiencia"],
                    ["+20", "ciudades"],
                    ["2", "oficinas: Tijuana y Aguascalientes"],
                  ].map(([n, t]) => (
                    <div key={t}>
                      <dd className="font-display text-[1.9rem] font-bold leading-none sm:text-[2.25rem]">{n}</dd>
                      <dt className="mt-1.5 text-[0.82rem] leading-snug text-white/75 sm:text-[0.9rem]">{t}</dt>
                    </div>
                  ))}
                </dl>
              </div>
              <LineasMizar />
            </div>

            {/* 2. Las propiedades en general */}
            <div className="container-x grid h-full content-start gap-6 pb-8 pt-7 sm:content-normal sm:gap-7 sm:pt-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pb-12 lg:pt-36">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[1.05rem] font-semibold text-accent sm:text-[1.25rem]">Propiedades en todo México</p>
                <h2 className="mt-4 text-balance font-display text-[1.95rem] font-bold leading-[1.1] tracking-tight sm:text-[2.4rem] lg:text-[2.6rem]">
                  Busca entre {totalPublicadas > 0 && <span className="text-accent">{totalPublicadas} </span>}propiedades
                </h2>
                <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-white/75 sm:text-[1.1rem]">Casas, departamentos, terrenos y cesiones en todo México. Busca por ciudad o entra por categoría.</p>
                <ul className="mt-6 flex flex-wrap gap-2">
                  {CATEGORIAS.filter((cat) => (catCounts as Record<string, number>)[cat.value]).map((cat) => (
                    <li key={cat.value}>
                      <Link
                        href={`/propiedades?cat=${cat.value}`}
                        className="inline-flex items-center gap-2 rounded-full border-2 border-white/25 px-4 py-2 text-[0.92rem] font-semibold text-white transition-colors hover:border-white/60"
                      >
                        {cat.label}
                        <span className="text-accent">{(catCounts as Record<string, number>)[cat.value]}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
              <form
                action="/propiedades"
                method="get"
                role="search"
                className="flex flex-col rounded-3xl bg-white p-5 text-navy shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)] sm:p-7"
              >
                <p className="font-display text-[1.15rem] font-bold leading-tight sm:text-[1.4rem]">¿Dónde buscas?</p>
                <label className="relative mt-4 block">
                  <span className="sr-only">Ciudad, estado o desarrollo</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-ink" />
                  <input
                    type="search"
                    name="q"
                    placeholder="Ciudad, estado o desarrollo"
                    className="h-12 w-full rounded-xl border-2 border-line bg-white pl-10 pr-3 text-[1rem] text-navy placeholder:text-ink/70 focus:border-navy focus:outline-none"
                  />
                </label>
                <div className="mt-2 flex gap-2">
                  <label className="relative flex-1">
                    <span className="sr-only">Qué buscas</span>
                    <select
                      name="cat"
                      defaultValue=""
                      className="h-12 w-full appearance-none rounded-xl border-2 border-line bg-white pl-4 pr-10 text-[0.95rem] font-medium text-navy focus:border-navy focus:outline-none"
                    >
                      <option value="">Todo</option>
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
                </div>
              </form>
                {topItems.length >= 3 && (
                  <ul className="mt-3 hidden grid-cols-3 gap-3 sm:grid">
                    {topItems.slice(0, 3).map((p) => (
                      <li key={p.slug}>
                        <Link href={`/propiedades/${p.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-white/10">
                          <Image src={p.image} alt="" fill sizes="180px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                          <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-navy/90 to-transparent px-2.5 pb-2 pt-6 text-[0.8rem] font-semibold text-white">
                            {p.title}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* 3. Los Venados: que quede claro que está en Tijuana */}
            <div className="container-x grid h-full content-start gap-6 pb-8 pt-7 sm:content-normal sm:gap-7 sm:pt-32 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pb-12 lg:pt-36">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[1.05rem] font-semibold text-accent sm:text-[1.25rem]">
                  <MapPin className="h-4 w-4" /> Desarrollo en Tijuana, Baja California
                </p>
                <h2 className="mt-4 text-balance font-display text-[1.95rem] font-bold leading-[1.1] tracking-tight sm:text-[2.4rem] lg:text-[2.6rem]">
                  <EditableText id="home.hero.title" value={c["home.hero.title"]} />
                </h2>
                <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed text-white/75 sm:text-[1.1rem]">
                  <EditableText id="home.hero.sub" value={c["home.hero.sub"]} multiline />
                </p>
                <p className="mt-6 flex items-baseline gap-2 border-l-4 border-accent pl-4">
                  <span className="font-display text-[1.9rem] font-bold leading-none text-white sm:text-[2.25rem]">
                    {formatAmount(vMensual)}
                  </span>
                  <span className="text-[0.95rem] leading-tight text-white/80">
                    {v.moneda} al mes
                    <br />
                    lote de {v.m2} m², {v.plazoMeses} meses
                  </span>
                </p>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
                  <Link href="#calculadora" className="btn-accent justify-center">
                    Calcular mi mensualidad
                  </Link>
                  <Link
                    href={venadosHref}
                    className="inline-flex items-center justify-center gap-1.5 py-2 text-[0.95rem] font-semibold text-white underline-offset-4 hover:underline"
                  >
                    Ver Los Venados <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
              <Link href={venadosHref} className="relative block aspect-[4/3] overflow-hidden rounded-3xl bg-white/10 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)]">
                <Image src={venadosFoto} alt="Tijuana, Baja California" fill sizes="(max-width: 1024px) 100vw, 560px" className="object-cover" />
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[0.9rem] font-bold text-navy">
                  <MapPin className="h-4 w-4 text-accent" /> Tijuana, B.C.
                </span>
                <span className="absolute right-4 top-4 rounded-md bg-navy/75 px-2 py-1 text-[0.75rem] font-medium text-white">
                  Vista aérea del terreno
                </span>
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/90 to-transparent px-4 pb-4 pt-12 text-[0.95rem] font-semibold text-white">
                  218 lotes · Blvd. 2000, salida a Tecate
                </span>
              </Link>
            </div>
          </HeroSlider>

        </section>

        {/* ---------- TOP ---------- */}
        {topItems.length > 0 && (
          <section className="bg-surface py-12 sm:py-16">
            <div className="container-x">
              <SectionHead
                title={
                  <>
                    Propiedades TOP
                    <InfoTip
                      label="Propiedades TOP"
                      tip="Lo mejor del inventario: las oportunidades de inversión que nuestro equipo considera más atractivas hoy."
                    />
                  </>
                }
                sub="Nuestras mejores opciones a nivel nacional, elegidas por el equipo."
                action={
                  <Link href="/top" className="btn-outline">
                    Ver todas <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
              <PropertyRail items={topItems} sortable />
            </div>
          </section>
        )}

        {/* ---------- ESTADOS ---------- */}
        {estadosConFoto.length > 0 && (
          <section className="py-14 sm:py-20">
            <div className="container-x">
              <SectionHead
                title="Propiedades por estado"
                sub="Tenemos propiedades en estos estados. Elige el tuyo y ve lo que hay disponible ahí."
                action={
                  <Link href="/estados" className="btn-outline">
                    Ver todos los estados <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </div>
            <EstadosStrips estados={estadosConFoto} />
          </section>
        )}

        {/* ---------- LOS VENADOS ---------- */}
        <section id="calculadora" className="scroll-mt-20 border-y-2 border-line bg-surface py-14 sm:py-20">
          <div className="container-x">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-surface lg:aspect-[5/4]">
                <Image src={venadosFoto} alt="Vista aérea del terreno de Los Venados, en Tijuana" fill sizes="(max-width: 1024px) 100vw, 600px" className="object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-[0.8rem] font-semibold text-navy">
                  Tijuana, B.C.
                </span>
                <span className="absolute right-3 top-3 flex h-9 w-9 flex-col items-center justify-center rounded-full bg-navy/80 text-[0.62rem] font-bold leading-none text-white" title="El norte queda hacia arriba">
                  <span className="text-accent">▲</span>N
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-navy/90 via-navy/55 to-transparent px-3 pb-3 pt-10">
                  <span className="text-white">
                    <span className="block text-[0.95rem] font-bold leading-tight">Vista aérea del terreno</span>
                    <span className="block text-[0.8rem] text-white/85">Blvd. 2000, por la salida a Tecate</span>
                  </span>
                  <VideoButton
                    src="/video/los-venados.mp4"
                    poster="/video/los-venados.jpg"
                    label="Ver video del terreno"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[0.85rem] font-semibold text-navy"
                  />
                </span>
              </div>
              <div>
                <h2 className="font-display text-[1.9rem] font-bold leading-[1.1] tracking-tight text-navy sm:text-[2.5rem]">
                  Desarrollo <EditableText id="home.venados.title" value={c["home.venados.title"]} />
                </h2>
                <p className="mt-1.5 text-[1.05rem] font-semibold text-accent-dark">Terrenos a mensualidades en Tijuana</p>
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
                <Link href={venadosHref} className="btn-outline mt-6 justify-center">
                  Ver Los Venados
                </Link>
              </div>
            </div>

            <div className="mt-14 sm:mt-20">
              <h2 className="font-display text-[1.75rem] font-bold leading-[1.15] tracking-tight text-navy sm:text-[2.25rem]">
                Arma tu plan de pagos en Los Venados
              </h2>
              <p className="mb-6 mt-2 text-[0.98rem] text-ink">
                Elige el tipo de lote, el enganche y el plazo. Te mandamos el plan de pagos exacto por WhatsApp.
              </p>
              <Calculadora defaults={{ ...v, plusvaliaPct: venados?.plusvaliaPct ?? 4, titulo: "Los Venados", tipos: LOTES_VENADOS }} detalleCerrado />
            </div>
          </div>
        </section>

        {/* ---------- DUEÑOS DE TERRENO Y BROKERS ---------- */}
        <section className="py-14 sm:py-20">
          <div className="container-x">
            <Aliados />
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="bg-surface py-14 sm:py-20">
          <div className="container-x max-w-4xl">
            <SectionHead title="Preguntas frecuentes" />
            <Faq groups={FAQ} initial="terrenos" />
            <p className="mt-8 text-[0.95rem] text-ink">
              ¿No encuentras tu respuesta?{" "}
              <ChatButton className="font-semibold text-accent underline-offset-4 hover:underline">
                Pregúntale a Mariana
              </ChatButton>
            </p>
          </div>
        </section>

        {/* ---------- CONTACTO ---------- */}
        <section id="contacto" className="scroll-mt-20 pt-14 sm:py-20">
          <div className="container-x">
            <div className="-mx-5 grid gap-8 bg-navy px-5 py-10 text-white sm:mx-0 sm:gap-10 sm:rounded-3xl sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-14 lg:p-14">
              <div>
                <h2 className="text-balance font-display text-[1.75rem] font-bold leading-[1.15] tracking-tight sm:text-[2.25rem]">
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
