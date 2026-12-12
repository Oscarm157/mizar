import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Todas las propiedades",
  description: "Catálogo completo de Mizar Credit: lotes, terrenos, casas con entrega inmediata y cesiones de derechos.",
  alternates: { canonical: "/propiedades" },
};

export default async function Page() {
  const items = await getProperties().catch(() => []);
  return (
    <CategoryPage
      current="/propiedades"
      crumb={{ href: "/propiedades", label: "Propiedades" }}
      eyebrow="Catálogo"
      title="Todas nuestras propiedades"
      sub="Filtra por estado y tipo. Si algo te late, el asesor te comparte la ficha completa."
      items={items}
      label="Propiedades"
      faqKey="mizar"
    />
  );
}
