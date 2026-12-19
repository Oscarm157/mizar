import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, MessageCircle } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import PageHero from "./PageHero";
import Explorer from "./Explorer";
import Catalogo from "./Catalogo";
import Faq from "./Faq";
import SectionHead from "./SectionHead";
import { ChatButton, LeadButton } from "./HeroActions";
import { CATEGORIAS, type Property } from "@/components/propiedades/data";
import { FAQ } from "@/lib/faq";

// Plantilla de las pestañas (entregas, desarrollos, terrenos, compra-venta,
// cesiones, TOP). Misma estructura en todas para que el visitante aprenda a
// navegar una vez: hero corto → inventario filtrable → bloque propio → FAQ → CTA.
export default function CategoryPage({
  eyebrow,
  title,
  sub,
  crumb,
  items,
  label,
  faqKey,
  current,
  intro,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  sub: ReactNode;
  crumb: { href: string; label: string };
  items: Property[];
  /** Nombre en plural para textos ("Terrenos"). */
  label: string;
  faqKey?: string;
  /** href actual, para no ofrecerlo en "sigue explorando". */
  current: string;
  /** Bloque arriba del inventario (p. ej. explicación de cesiones). */
  intro?: ReactNode;
  /** Bloque debajo del inventario (p. ej. calculadora). */
  children?: ReactNode;
}) {
  const faqGroups = faqKey ? FAQ.filter((g) => g.key === faqKey || g.key === "mizar") : [];
  const catalogo = items.length >= 6;
  const otras = CATEGORIAS.filter((c) => c.href !== current);

  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          eyebrow={eyebrow}
          title={title}
          sub={sub}
          crumbs={[crumb]}
          compact={catalogo}
          aside={
            /* En celular la barra inferior ya trae "Asesor IA": aquí sobraría. */
            <ChatButton
              prompt={`Hola, me interesan ${label.toLowerCase()}`}
              className="btn whitespace-nowrap text-white ring-1 ring-white/40 hover:bg-white hover:text-navy"
            >
              <MessageCircle className="h-4 w-4" /> Pregúntale al asesor
            </ChatButton>
          }
        />

        {intro}

        <section className={catalogo ? "py-6 sm:py-8" : "py-8 sm:py-12"}>
          <div className="container-x">
            {/* Con inventario suficiente, buscador completo con filtros; con poco,
                la rejilla simple (los filtros sobre 3 tarjetas solo estorban). */}
            {catalogo ? <Catalogo items={items} /> : <Explorer items={items} label={label} />}
          </div>
        </section>

        {children}

        <section className="bg-surface py-14 sm:py-20">
          <div className="container-x">
            <SectionHead eyebrow="Sigue explorando" title="Otras formas de invertir con Mizar" />
            <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0 lg:grid-cols-4">
              {otras.slice(0, 4).map((c) => (
                <Link
                  key={c.href}
                  href={c.href}
                  className="group flex min-w-[15rem] shrink-0 flex-col justify-between rounded-3xl bg-white p-5 ring-1 ring-line transition-shadow hover:shadow-lg sm:min-w-0"
                >
                  <div>
                    <p className="font-semibold text-navy">{c.label}</p>
                    <p className="mt-1.5 text-[0.88rem] leading-relaxed text-ink">{c.tagline}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-accent">
                    Ver {c.label.toLowerCase()}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {faqGroups.length > 0 && (
          <section className="py-14 sm:py-20">
            <div className="container-x max-w-4xl">
              <SectionHead center eyebrow="Preguntas frecuentes" title="Antes de decidir" />
              <Faq groups={faqGroups} initial={faqKey} />
            </div>
          </section>
        )}

        <section className="bg-navy py-12 text-white sm:py-16">
          <div className="container-x flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[1.6rem] font-bold leading-tight sm:text-[2rem]">
                ¿No viste lo que buscas?
              </h2>
              <p className="mt-2 max-w-xl text-white/75">
                Cuéntanos qué necesitas y te mandamos opciones que aún no están publicadas.
              </p>
            </div>
            <LeadButton ctx={{ title: "Te ayudamos a encontrarla", interes: label }}>
              Quiero que me busquen
            </LeadButton>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
