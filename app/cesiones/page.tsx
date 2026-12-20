import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Cesiones de derechos de remates hipotecarios",
  description:
    "Cesiones de derechos de remates hipotecarios con descuento sobre el valor de mercado, en todo México. Operaciones de contado con acompañamiento legal.",
  alternates: { canonical: "/cesiones" },
};

const PUNTOS = [
  {
    title: "Descuento sobre valor de mercado",
    text: "El precio refleja la etapa del juicio: entre más inicial, mayor descuento.",
  },
  {
    title: "Solo de contado",
    text: "El inmueble tiene un gravamen, por eso no aplica crédito bancario, Infonavit ni Fovissste.",
  },
  {
    title: "Seguimiento legal",
    text: "Te explicamos la etapa procesal de cada caso y el tiempo estimado de adjudicación.",
  },
];

export default async function Page() {
  const items = await getProperties({ categoria: "cesion" }).catch(() => []);
  return (
    <CategoryPage
      current="/cesiones"
      preset="cesion"
      crumb={{ href: "/cesiones", label: "Cesiones" }}
      eyebrow="Cesiones de derechos"
      title="Remates hipotecarios con descuento"
      sub="Adquiere los derechos de cobro y adjudicación de un inmueble hipotecado ante notario público."
      items={items}
      label="Cesiones de derechos"
      faqKey="cesiones"
      intro={
        <section className="border-b border-line bg-white">
          <details className="container-x group py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[0.92rem] text-navy [&::-webkit-details-marker]:hidden">
              <span>
                <strong>Solo de contado.</strong> El descuento depende de la etapa legal de cada caso.
              </span>
              <span className="flex shrink-0 items-center gap-1 font-semibold text-accent-dark">
                <span className="hidden sm:inline">Cómo funcionan</span>
                <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
              </span>
            </summary>
            <div className="grid gap-4 pb-3 pt-4 sm:grid-cols-3">
              {PUNTOS.map((p) => (
                <div key={p.title}>
                  <p className="font-semibold text-navy">{p.title}</p>
                  <p className="mt-1 text-[0.9rem] leading-relaxed text-ink">{p.text}</p>
                </div>
              ))}
            </div>
          </details>
        </section>
      }
    />
  );
}
