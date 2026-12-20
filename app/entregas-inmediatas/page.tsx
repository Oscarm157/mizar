import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Casas con entrega inmediata",
  description:
    "Casas y departamentos con entrega inmediata en todo México, disponibles para compra-venta sin complicaciones y precio por debajo del valor de mercado.",
  alternates: { canonical: "/entregas-inmediatas" },
};

export default async function Page() {
  const items = await getProperties({ categoria: "entrega-inmediata" }).catch(() => []);
  return (
    <CategoryPage
      current="/entregas-inmediatas"
      preset="entrega-inmediata"
      crumb={{ href: "/entregas-inmediatas", label: "Entregas inmediatas" }}
      eyebrow="Entregas inmediatas"
      title="Casas y departamentos con entrega inmediata"
      sub="Disponibles para compra-venta sin complicaciones, a precio por debajo del valor de mercado."
      items={items}
      label="Casas con entrega inmediata"
      faqKey="mizar"
    />
  );
}
