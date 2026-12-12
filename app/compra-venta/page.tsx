import type { Metadata } from "next";
import CategoryPage from "@/components/site/CategoryPage";
import { getProperties } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Propiedades en compra-venta",
  description: "Propiedades en venta tradicional con escrituras en orden, con acompañamiento de principio a fin.",
  alternates: { canonical: "/compra-venta" },
};

export default async function Page() {
  const items = await getProperties({ categoria: "compra-venta" }).catch(() => []);
  return (
    <CategoryPage
      current="/compra-venta"
      crumb={{ href: "/compra-venta", label: "Compra-venta" }}
      eyebrow="Compra-venta"
      title="Propiedades en venta tradicional"
      sub="Escrituras en orden y acompañamiento de un asesor hasta la firma."
      items={items}
      label="Propiedades en compra-venta"
      faqKey="mizar"
    />
  );
}
