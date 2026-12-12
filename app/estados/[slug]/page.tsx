import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryPage from "@/components/site/CategoryPage";
import { getEstado, getEstados, getProperties } from "@/lib/properties";
import { isStateSlug, stateName } from "@/lib/mexicoStates";

export const revalidate = 300;

export async function generateStaticParams() {
  const estados = await getEstados().catch(() => []);
  return estados.filter((e) => e.active).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isStateSlug(slug)) return {};
  const name = stateName(slug);
  return {
    title: `Propiedades en ${name}`,
    description: `Casas, terrenos y oportunidades de inversión en ${name} con Mizar Credit.`,
    alternates: { canonical: `/estados/${slug}` },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isStateSlug(slug)) notFound();
  const [estado, items] = await Promise.all([
    getEstado(slug).catch(() => null),
    getProperties({ estado: slug }).catch(() => []),
  ]);
  const name = stateName(slug);
  return (
    <CategoryPage
      current={`/estados/${slug}`}
      crumb={{ href: `/estados/${slug}`, label: name }}
      eyebrow="Propiedades por estado"
      title={`Propiedades en ${name}`}
      sub={
        estado?.intro ??
        `Lotes, casas con entrega inmediata y oportunidades de inversión en ${name}.`
      }
      items={items}
      label="Propiedades"
      faqKey="mizar"
    />
  );
}
