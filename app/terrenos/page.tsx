import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Terrenos y macrolotes en venta",
  description:
    "Terrenos y macrolotes para construir, invertir o desarrollar, con escrituras en orden. Opciones con financiamiento directo.",
  alternates: { canonical: "/terrenos" },
};

export default async function Page() {
  const [terrenos, desarrollos, tipoTerreno, tipoLote] = await Promise.all([
    getProperties({ categoria: "terreno" }).catch(() => []),
    getProperties({ categoria: "desarrollo" }).catch(() => []),
    getProperties({ tipo: "terreno" }).catch(() => []),
    getProperties({ tipo: "lote" }).catch(() => []),
  ]);
  // Quien busca terreno quiere ver todo lo que es tierra: lotes de desarrollos,
  // terrenos sueltos y también los que vienen de cesión o entrega inmediata.
  const vistos = new Set<string>();
  const items = [...desarrollos, ...terrenos, ...tipoLote, ...tipoTerreno].filter((p) =>
    vistos.has(p.slug) ? false : (vistos.add(p.slug), true)
  );
  return (
    <CategoryPage
      current="/terrenos"
      preset="terrenos"
      crumb={{ href: "/terrenos", label: "Terrenos" }}
      eyebrow="Terrenos"
      title="Terrenos para construir o invertir"
      sub="Lotes urbanizados, terrenos y macrolotes con la situación legal en orden. Varios con financiamiento directo."
      items={items}
      label="Terrenos"
      faqKey="terrenos"
    />
  );
}
