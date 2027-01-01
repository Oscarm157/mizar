import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import PageHero from "./PageHero";
import Explorer from "./Explorer";
import Catalogo from "./Catalogo";
import Faq from "./Faq";
import SectionHead from "./SectionHead";
import { LeadButton } from "./HeroActions";
import { CATEGORIAS, type Property } from "@/components/propiedades/data";
import { FAQ } from "@/lib/faq";
import { getCategoriaCounts, getProperties } from "@/lib/properties";

// Plantilla de las pestañas (entregas, desarrollos, terrenos, compra-venta,
// cesiones, TOP). Misma estructura en todas para que el visitante aprenda a
// navegar una vez: hero corto → inventario filtrable → bloque propio → FAQ → CTA.
export default async function CategoryPage({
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
  preset,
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
  /** Casilla de "Qué buscas" que llega marcada (top, entrega-inmediata, terrenos, cesion). */
  preset?: string;
}) {
  const faqGroups = faqKey ? FAQ.filter((g) => g.key === faqKey || g.key === "mizar") : [];
  // Con casilla premarcada el buscador recibe todo el inventario: al desmarcarla se ve lo demás.
  const todo = preset ? await getProperties().catch(() => [] as Property[]) : [];
  const catalogo = preset ? todo.length >= 6 : items.length >= 6;
  const counts = await getCategoriaCounts().catch(() => ({}) as Record<string, number>);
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
          compact
        />

        {intro}

        <section className={catalogo ? "py-6 sm:py-8" : "py-8 sm:py-12"}>
          <div className="container-x">
            {/* Con inventario suficiente, buscador completo con filtros; con poco,
                la rejilla simple (los filtros sobre 3 tarjetas solo estorban). */}
            {catalogo ? <Catalogo items={preset ? todo : items} presetCat={preset} /> : <Explorer items={items} label={label} />}
          </div>
        </section>

        {children}

        {/* Navegación a las otras pestañas: una línea de enlaces, sin tarjetas. */}
        <section className="border-t border-line py-10 sm:py-12">
          <div className="container-x">
            <p className="font-display text-[1.3rem] font-bold text-navy sm:text-[1.5rem]">Otras categorías</p>
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-3 text-[1rem]">
              {otras.filter((c) => counts[c.value]).map((c) => (
                <li key={c.href}>
                  <Link href={c.href} className="group inline-flex items-baseline gap-2 font-semibold text-navy hover:text-accent">
                    {c.label}
                    {counts[c.value] >= 3 && <span className="text-[0.85rem] font-normal text-ink">{counts[c.value]}</span>}
                    <ArrowRight className="h-4 w-4 self-center transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {faqGroups.length > 0 && (
          <section className="py-14 sm:py-20">
            <div className="container-x max-w-4xl">
              <SectionHead eyebrow="Preguntas frecuentes" title="Preguntas frecuentes" />
              <Faq groups={faqGroups} initial={faqKey} />
            </div>
          </section>
        )}

        {/* Con 1 o 2 propiedades el listado ya trae su propio "avísame": no se repite. */}
        {items.length >= 3 && (
        <section className="bg-navy py-12 text-white sm:py-16">
          <div className="container-x flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-[1.6rem] font-bold leading-tight sm:text-[2rem]">
                ¿No encontraste la propiedad que buscas?
              </h2>
              <p className="mt-2 max-w-xl text-white/75">
                Indícanos qué necesitas y te enviaremos opciones que aún no están publicadas.
              </p>
            </div>
            <LeadButton ctx={{ title: "Te ayudamos a encontrarla", interes: label }}>
              Solicitar opciones
            </LeadButton>
          </div>
        </section>
        )}
      </main>
      <Footer />
    </>
  );
}
