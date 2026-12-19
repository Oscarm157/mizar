import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import Aliados from "@/components/site/Aliados";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Terrenos y macrolotes en venta",
  description:
    "Terrenos y macrolotes para construir, invertir o desarrollar, con escrituras en orden. Opciones con financiamiento directo.",
  alternates: { canonical: "/terrenos" },
};

export default async function Page() {
  const [terrenos, desarrollos] = await Promise.all([
    getProperties({ categoria: "terreno" }).catch(() => []),
    getProperties({ categoria: "desarrollo" }).catch(() => []),
  ]);
  // Los lotes de desarrollos también son terrenos para quien busca aquí.
  const items = [...desarrollos, ...terrenos];
  return (
    <CategoryPage
      current="/terrenos"
      crumb={{ href: "/terrenos", label: "Terrenos" }}
      eyebrow="Terrenos"
      title="Terrenos para construir o invertir"
      sub="Lotes urbanizados, terrenos y macrolotes con la situación legal en orden. Varios con financiamiento directo."
      items={items}
      label="Terrenos"
      faqKey="terrenos"
    >
      <section className="pb-12 sm:pb-16">
        <div className="container-x">
          <Aliados />
        </div>
      </section>
    </CategoryPage>
  );
}
