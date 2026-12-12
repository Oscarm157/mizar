import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Calculator,
  FileCheck2,
  Home as HomeIcon,
  Landmark,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trees,
} from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import SectionHead from "@/components/site/SectionHead";
import PropertyRail from "@/components/site/PropertyRail";
import Calculadora from "@/components/site/Calculadora";
import Finder from "@/components/site/Finder";
import EstadosGrid from "@/components/site/EstadosGrid";
import Faq from "@/components/site/Faq";
import LeadForm from "@/components/site/LeadForm";
import { AskBubble, ChatButton } from "@/components/site/HeroActions";
import { LogoMark } from "@/components/Logo";
import Reveal from "@/components/Reveal";
import { EditableText } from "@/components/editable/Editable";
import { CATEGORIAS, formatAmount, formatMoney, totalPrice } from "@/components/propiedades/data";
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

const CAT_ICON = {
  desarrollo: Trees,
  "entrega-inmediata": HomeIcon,
  terreno: MapPin,
  "compra-venta": Building2,
  cesion: Landmark,
} as const;

const PASOS = [
  {
    n: "01",
    title: "Elige",
    text: "Explora el catálogo, usa la calculadora o pregúntale al asesor qué te conviene según tu presupuesto.",
  },
  {
    n: "02",
    title: "Aparta",
    text: "Con el 10% de enganche apartas tu lote. Te entregamos contrato y plano con manzana y número.",
  },
  {
    n: "03",
    title: "Paga y escritura",
    text: "Mensualidades fijas sin intereses hasta 120 meses. Al liquidar, escrituras a tu nombre.",
  },
];

const PILARES = [
  { icon: FileCheck2, title: "Escrituras en orden", text: "Propiedad privada, no ejido. Documentación lista para revisar." },
  { icon: ShieldCheck, title: "Sin anticipos", text: "Nunca pedimos pagos por adelantado para mostrarte opciones." },
  { icon: MapPin, title: "Presencia nacional", text: "Oficinas en Tijuana y Aguascalientes, inventario en más de 20 ciudades." },
  { icon: BadgeCheck, title: "Más de 15 años", text: "Experiencia en mercado inmobiliario y carteras hipotecarias." },
];

export default async function Home() {
  const [c, venados, top, estados, catCounts, finderCounts] = await Promise.all([
    contentMany({
      "home.hero.eyebrow": "Nuevo desarrollo · Los Venados, Tijuana",
      "home.hero.title": "Tu terreno en Tijuana desde 10% de enganche",
      "home.hero.sub":
        "Lotes escriturados con mensualidades fijas sin intereses hasta 120 meses. Y si buscas algo listo para habitar, tenemos casas con entrega inmediata en todo México.",
      "home.venados.title": "Los Venados, el desarrollo que se paga solo con el tiempo",
      "home.venados.sub":
        "220 lotes a minutos de Rancho Casián y la salida a Tecate. Calcula tu mensualidad y aparta el tuyo antes de que suba el precio.",
      "home.finder.title": "Encuentra tu propiedad en 3 pasos",
      "home.finder.sub": "Contesta tres preguntas y te mostramos cuántas opciones hay para ti.",
      "home.cta.title": "¿Hablamos de tu próxima inversión?",
      "home.cta.sub":
        "Déjanos tus datos y un asesor te comparte disponibilidad, plano y la corrida exacta. Sin compromiso.",
    }),
    getPropertyBySlug("los-venados").catch(() => null),
    getFeaturedProperties(12).catch(() => []),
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
  const totalPublicadas = Object.values(catCounts).reduce((a, b) => a + b, 0);
  const topItems = top.filter((p) => p.slug !== "los-venados");

  return (
    <>
      <Navbar dark />
      <main>
        {/* ---------- HERO ---------- */}
        <section className="relative overflow-hidden bg-mizar-gradient text-white">
          <HeroDecor />
          <div className="container-x relative grid grid-cols-[minmax(0,1fr)] gap-10 pb-12 pt-24 sm:pt-28 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-14 lg:pb-24 lg:pt-36">
            <div>
              <Reveal immediate>
                <Link
                  href={venadosHref}
                  className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-[0.8rem] font-medium ring-1 ring-white/20 backdrop-blur transition-colors hover:bg-white/15"
                >
                  <span className="rounded-full bg-accent px-2.5 py-0.5 text-[0.7rem] font-semibold uppercase tracking-wide">
                    Nuevo
                  </span>
                  <EditableText id="home.hero.eyebrow" value={c["home.hero.eyebrow"]} />
                </Link>
              </Reveal>
              <Reveal immediate delay={0.05}>
                <h1 className="mt-5 text-balance font-display text-[2.35rem] font-bold leading-[1.05] tracking-tight sm:text-[3.2rem] lg:text-[3.9rem]">
                  <EditableText id="home.hero.title" value={c["home.hero.title"]} />
                </h1>
              </Reveal>
              <Reveal immediate delay={0.1}>
                <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-white/80 sm:text-[1.12rem]">
                  <EditableText id="home.hero.sub" value={c["home.hero.sub"]} multiline />
                </p>
              </Reveal>
              <Reveal immediate delay={0.15}>
                <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                  <Link href="#calculadora" className="btn-accent justify-center">
                    <Calculator className="h-4 w-4" />
                    Calcular mi mensualidad
                  </Link>
                  <ChatButton
                    prompt="Hola, quiero información de Los Venados"
                    className="btn justify-center bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"
                  >
                    <Sparkles className="h-4 w-4" />
                    Pregúntale al asesor
                  </ChatButton>
                </div>
              </Reveal>
              <Reveal immediate delay={0.2}>
                <div className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
                  <AskBubble text="¿Cuánto pago al mes por un lote?" />
                  <AskBubble text="¿Tienen casas para entrega inmediata?" />
                  <AskBubble text="Soy broker, ¿cómo trabajamos?" />
                </div>
              </Reveal>
            </div>

            {/* Tarjeta de "corrida rápida" de Los Venados */}
            <Reveal immediate delay={0.15} variant="scale">
              <Link
                href="#calculadora"
                className="group relative block overflow-hidden rounded-[1.75rem] bg-white p-6 text-navy shadow-[0_30px_80px_-30px_rgba(0,10,40,0.7)] sm:p-7"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-violet">
                    Corrida de ejemplo
                  </p>
                  <span className="rounded-full bg-accent-light px-3 py-1 text-[0.72rem] font-semibold text-accent-dark">
                    0% intereses
                  </span>
                </div>
                <p className="mt-4 text-[0.95rem] text-ink">
                  Lote de {v.m2} m² en Los Venados × {formatMoney(v.precioM2, v.moneda)}/m²
                </p>
                <p className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-[3rem] font-bold leading-none tracking-tight sm:text-[3.6rem]">
                    {formatAmount(vMensual)}
                  </span>
                  <span className="text-[0.95rem] font-medium text-ink">
                    {v.moneda} al mes
                  </span>
                </p>
                <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-surface p-3 text-center">
                  <Stat label="Enganche" value={formatAmount(vEnganche)} />
                  <Stat label="Plazo" value={`${v.plazoMeses} meses`} />
                  <Stat label="Total" value={formatAmount(vTotal)} />
                </div>
                <p className="mt-5 inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-accent">
                  Ajusta tus propios números
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            </Reveal>
          </div>

          {/* Accesos por categoría */}
          <div className="container-x relative pb-8 lg:pb-12">
            <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
              {CATEGORIAS.map((cat) => {
                const Icon = CAT_ICON[cat.value];
                const n = catCounts[cat.value] ?? 0;
                return (
                  <Link
                    key={cat.value}
                    href={cat.href}
                    className="group flex min-w-[9.5rem] shrink-0 flex-col justify-between gap-6 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.14] sm:min-w-0"
                  >
                    <Icon className="h-5 w-5 text-accent" />
                    <div>
                      <p className="text-[0.95rem] font-semibold leading-tight">{cat.short}</p>
                      <p className="mt-0.5 text-[0.78rem] text-white/65">
                        {n > 0 ? `${n} disponibles` : "Ver más"}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------- LOS VENADOS + CALCULADORA ---------- */}
        <section id="calculadora" className="scroll-mt-20 bg-canvas py-16 sm:py-24">
          <div className="container-x">
            <SectionHead
              eyebrow="Desarrollo estrella"
              title={<EditableText id="home.venados.title" value={c["home.venados.title"]} />}
              sub={<EditableText id="home.venados.sub" value={c["home.venados.sub"]} multiline />}
              action={
                <Link href={venadosHref} className="btn-outline">
                  Ver Los Venados <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
            <div className="no-scrollbar -mx-5 mb-8 flex gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
              <Fact big="220" label="lotes disponibles" />
              <Fact big={formatAmount(v.precioM2)} label={`${v.moneda} por m²`} />
              <Fact big={`${v.enganchePct}%`} label="de enganche" />
              <Fact big={`${v.plazoMeses}`} label="meses sin intereses" />
            </div>
            <Calculadora
              defaults={{ ...v, plusvaliaPct: venados?.plusvaliaPct ?? 8, titulo: "Los Venados" }}
            />
            <p className="mt-4 text-[0.8rem] text-ink">
              Lotes comerciales de la manzana 1 a 350 USD/m². Precios sujetos a disponibilidad.
            </p>
          </div>
        </section>

        {/* ---------- TOP ---------- */}
        {topItems.length > 0 && (
          <section className="py-16 sm:py-24">
            <div className="container-x">
              <SectionHead
                eyebrow="Propiedades TOP"
                title="Las que más se están moviendo"
                sub="Seleccionadas por nuestro equipo esta semana. Desliza para ver más."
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

        {/* ---------- FINDER ---------- */}
        <section className="bg-surface py-16 sm:py-24">
          <div className="container-x">
            <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
              <div>
                <p className="text-[0.75rem] font-semibold uppercase tracking-[0.18em] text-violet">
                  Búsqueda guiada
                </p>
                <h2 className="mt-3 text-balance font-display text-[1.9rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.5rem]">
                  <EditableText id="home.finder.title" value={c["home.finder.title"]} />
                </h2>
                <p className="mt-4 max-w-md text-[1.02rem] leading-relaxed text-ink">
                  <EditableText id="home.finder.sub" value={c["home.finder.sub"]} multiline />
                </p>
                {totalPublicadas > 0 && (
                  <p className="mt-6 text-[0.9rem] text-ink">
                    <span className="font-display text-[1.6rem] font-bold text-navy">{totalPublicadas}</span>{" "}
                    propiedades publicadas hoy en {estados.length} estados
                  </p>
                )}
              </div>
              <Finder estados={estados.map((e) => ({ slug: e.slug, name: e.name }))} counts={finderCounts} />
            </div>
          </div>
        </section>

        {/* ---------- ESTADOS ---------- */}
        {estados.length > 0 && (
          <section className="py-16 sm:py-24">
            <div className="container-x">
              <SectionHead
                eyebrow="Presencia nacional"
                title="Propiedades en todo México"
                sub="Elige un estado y ve lo que tenemos disponible ahí."
                action={
                  <Link href="/estados" className="btn-outline">
                    Ver los 32 estados <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
              <EstadosGrid estados={estados} limit={8} />
            </div>
          </section>
        )}

        {/* ---------- CÓMO FUNCIONA ---------- */}
        <section className="relative overflow-hidden bg-navy py-16 text-white sm:py-24">
          <LogoMark className="pointer-events-none absolute -right-24 -top-24 h-[28rem] w-[28rem] text-white/[0.04]" />
          <div className="container-x relative">
            <SectionHead
              dark
              eyebrow="Cómo funciona"
              title="De la idea a tus escrituras, en 3 pasos"
              sub="Sin bancos ni buró. Tratas directo con nosotros."
            />
            <ol className="grid gap-4 sm:grid-cols-3">
              {PASOS.map((p) => (
                <li key={p.n} className="rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/10">
                  <span className="font-display text-[2.4rem] font-bold leading-none text-accent">{p.n}</span>
                  <h3 className="mt-4 text-[1.2rem] font-semibold">{p.title}</h3>
                  <p className="mt-2 text-[0.95rem] leading-relaxed text-white/75">{p.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-white/10 pt-10 lg:grid-cols-4">
              {PILARES.map((p) => (
                <div key={p.title}>
                  <p.icon className="h-6 w-6 text-lavender" />
                  <p className="mt-3 font-semibold">{p.title}</p>
                  <p className="mt-1 text-[0.88rem] leading-relaxed text-white/65">{p.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="py-16 sm:py-24">
          <div className="container-x max-w-4xl">
            <SectionHead center eyebrow="Preguntas frecuentes" title="Lo que más nos preguntan" />
            <Faq groups={FAQ} initial="terrenos" />
            <p className="mt-8 text-center text-[0.95rem] text-ink">
              ¿No encuentras tu respuesta?{" "}
              <ChatButton className="font-semibold text-accent underline-offset-4 hover:underline">
                Pregúntale al asesor
              </ChatButton>
            </p>
          </div>
        </section>

        {/* ---------- CTA FINAL ---------- */}
        <section id="contacto" className="scroll-mt-20 bg-mizar-gradient py-16 text-white sm:py-24">
          <div className="container-x grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-balance font-display text-[2rem] font-bold leading-tight tracking-tight sm:text-[2.8rem]">
                <EditableText id="home.cta.title" value={c["home.cta.title"]} />
              </h2>
              <p className="mt-4 max-w-lg text-[1.05rem] leading-relaxed text-white/80">
                <EditableText id="home.cta.sub" value={c["home.cta.sub"]} multiline />
              </p>
            </div>
            <div className="rounded-[1.75rem] bg-white p-5 text-navy shadow-xl sm:p-8">
              <LeadForm interes="Lote con financiamiento" />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.7rem] font-medium uppercase tracking-wide text-ink">{label}</p>
      <p className="mt-0.5 text-[0.95rem] font-semibold">{value}</p>
    </div>
  );
}

function Fact({ big, label }: { big: string; label: string }) {
  return (
    <div className="min-w-[8.5rem] shrink-0 rounded-2xl bg-white p-4 ring-1 ring-line sm:min-w-0 sm:p-5">
      <p className="font-display text-[1.9rem] font-bold leading-none tracking-tight text-navy sm:text-[2.3rem]">
        {big}
      </p>
      <p className="mt-2 text-[0.85rem] text-ink">{label}</p>
    </div>
  );
}

// Líneas topográficas + estrella: guiño al terreno sin cargar imágenes.
function HeroDecor() {
  return (
    <>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]"
        preserveAspectRatio="none"
        viewBox="0 0 1200 800"
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <path
            key={i}
            d={`M-50 ${520 - i * 48} C 250 ${420 - i * 40}, 450 ${640 - i * 52}, 700 ${500 - i * 44} S 1100 ${380 - i * 36}, 1260 ${470 - i * 46}`}
            fill="none"
            stroke="white"
            strokeWidth="1.2"
          />
        ))}
      </svg>
      <LogoMark className="pointer-events-none absolute -bottom-40 -left-32 h-[30rem] w-[30rem] text-white/[0.05]" />
    </>
  );
}
