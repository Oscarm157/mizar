import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import Calculadora, { LOTES_VENADOS } from "@/components/site/Calculadora";
import SectionHead from "@/components/site/SectionHead";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Desarrollos y lotes con financiamiento",
  description:
    "Lotes en desarrollos con 10% de enganche y hasta 120 meses sin intereses. Los Venados, Tijuana: 218 lotes escriturados.",
  alternates: { canonical: "/desarrollos" },
};

export default async function Page() {
  const items = await getProperties({ categoria: "desarrollo" }).catch(() => []);
  const ref = items.find((p) => p.precioM2) ?? items[0];
  return (
    <CategoryPage
      current="/desarrollos"
      crumb={{ href: "/desarrollos", label: "Desarrollos" }}
      eyebrow="Desarrollos"
      title="Lotes con 10% de enganche y hasta 120 meses"
      sub="Financiamiento directo con el desarrollador: sin bancos, sin buró y sin intereses."
      items={items}
      label="Desarrollos"
      faqKey="terrenos"
    >
      <section id="calculadora" className="scroll-mt-20 bg-canvas py-14 sm:py-20">
        <div className="container-x">
          <SectionHead
            eyebrow="Calculadora"
            title="¿Cuánto pagarías al mes?"
            sub="Elige tu lote y ve tu enganche, tu mensualidad y cuánto podría subir de valor."
          />
          <Calculadora
            defaults={{
              m2: ref?.terrenoM2 ?? 160,
              precioM2: ref?.precioM2 ?? 250,
              moneda: ref?.moneda ?? "USD",
              enganchePct: ref?.enganchePct ?? 10,
              plazoMeses: ref?.plazoMeses ?? 120,
              plusvaliaPct: ref?.plusvaliaPct ?? 4,
              titulo: ref?.title,
              tipos: ref?.slug === "los-venados" ? LOTES_VENADOS : undefined,
            }}
          />
        </div>
      </section>
    </CategoryPage>
  );
}
