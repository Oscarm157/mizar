import type { Metadata } from "next";
import { Gavel, Percent, Wallet } from "lucide-react";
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
    icon: Percent,
    title: "Descuento sobre valor de mercado",
    text: "El precio refleja la etapa del juicio: entre más inicial, mayor descuento.",
  },
  {
    icon: Wallet,
    title: "Solo de contado",
    text: "El inmueble tiene un gravamen, por eso no aplica crédito bancario, Infonavit ni Fovissste.",
  },
  {
    icon: Gavel,
    title: "Seguimiento legal",
    text: "Te explicamos la etapa procesal de cada caso y el tiempo estimado de adjudicación.",
  },
];

export default async function Page() {
  const items = await getProperties({ categoria: "cesion" }).catch(() => []);
  return (
    <CategoryPage
      current="/cesiones"
      crumb={{ href: "/cesiones", label: "Cesiones" }}
      eyebrow="Cesiones de derechos"
      title="Remates hipotecarios con descuento"
      sub="Adquiere los derechos de cobro y adjudicación de un inmueble hipotecado ante notario público."
      items={items}
      label="Cesiones de derechos"
      faqKey="cesiones"
      intro={
        <section className="border-b border-line bg-white py-8">
          <div className="container-x grid gap-5 sm:grid-cols-3">
            {PUNTOS.map((p) => (
              <div key={p.title} className="flex gap-3">
                <p.icon className="mt-0.5 h-5 w-5 shrink-0 text-violet" />
                <div>
                  <p className="font-semibold text-navy">{p.title}</p>
                  <p className="mt-1 text-[0.88rem] leading-relaxed text-ink">{p.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      }
    />
  );
}
