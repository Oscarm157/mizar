import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getFeaturedProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Propiedades TOP",
  description: "Las propiedades destacadas de Mizar Credit esta semana: lotes, casas y oportunidades en todo México.",
  alternates: { canonical: "/top" },
};

export default async function Page() {
  const items = await getFeaturedProperties(60).catch(() => []);
  return (
    <CategoryPage
      current="/top"
      preset="top"
      crumb={{ href: "/top", label: "Propiedades TOP" }}
      eyebrow="Propiedades TOP"
      title="Nuestra selección de propiedades"
      sub="TOP son las opciones que nuestro equipo recomienda por precio, ubicación y potencial."
      items={items}
      label="Propiedades destacadas"
      faqKey="mizar"
    />
  );
}
