import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Casas con entrega inmediata",
  description:
    "Casas y departamentos listos para habitar o rentar en todo México, con escrituras en orden y precio por debajo del valor de mercado.",
  alternates: { canonical: "/entregas-inmediatas" },
};

export default async function Page() {
  const items = await getProperties({ categoria: "entrega-inmediata" }).catch(() => []);
  return (
    <CategoryPage
      current="/entregas-inmediatas"
      crumb={{ href: "/entregas-inmediatas", label: "Entregas inmediatas" }}
      eyebrow="Entregas inmediatas"
      title="Casas listas para habitar o rentar"
      sub="Llave en mano, con posesión inmediata y precio por debajo del valor de mercado."
      items={items}
      label="Casas con entrega inmediata"
      faqKey="mizar"
    />
  );
}
