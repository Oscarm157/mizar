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
      title="Encuentra tu propiedad"
      sub="Todo nuestro inventario en un solo lugar: lotes, terrenos, casas y cesiones. Filtra por estado, precio y tipo."
      items={items}
      label="Propiedades"
      faqKey="mizar"
    />
  );
}
