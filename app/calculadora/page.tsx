import type { Metadata } from "next";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import Calculadora, { LOTES_VENADOS } from "@/components/site/Calculadora";
import { getPropertyBySlug } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Calculadora de enganche y mensualidades",
  description:
    "Calcula el enganche, la mensualidad y la plusvalía estimada de tu lote. 10% de enganche y hasta 120 meses sin intereses.",
  alternates: { canonical: "/calculadora" },
};

export default async function CalculadoraPage() {
  const v = await getPropertyBySlug("los-venados").catch(() => null);
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          eyebrow="Calculadora"
          title="¿Cuánto pagarías al mes por tu lote?"
          sub="Metros × precio por m² = total. Das el enganche y el resto lo pagas en mensualidades fijas, sin intereses."
          crumbs={[{ href: "/calculadora", label: "Calculadora" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x">
            <Calculadora
              defaults={{
                m2: v?.terrenoM2 ?? 160,
                precioM2: v?.precioM2 ?? 250,
                moneda: v?.moneda ?? "USD",
                enganchePct: v?.enganchePct ?? 10,
                plazoMeses: v?.plazoMeses ?? 120,
                plusvaliaPct: v?.plusvaliaPct ?? 4,
                titulo: v?.title ?? "Los Venados",
                tipos: LOTES_VENADOS,
              }}
            />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
