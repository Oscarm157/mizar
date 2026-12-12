import type { Metadata } from "next";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import EstadosGrid from "@/components/site/EstadosGrid";
import { getEstados } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Propiedades por estado",
  description: "Encuentra lotes, casas y oportunidades de inversión en los 32 estados de México.",
  alternates: { canonical: "/estados" },
};

export default async function Page() {
  const estados = await getEstados().catch(() => []);
  const activos = estados.filter((e) => e.active);
  const proximos = estados.filter((e) => !e.active);
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          eyebrow="Presencia nacional"
          title="Propiedades en todo México"
          sub={`Inventario activo en ${activos.length} estados. Elige uno para ver lo disponible.`}
          crumbs={[{ href: "/estados", label: "Estados" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x">
            <EstadosGrid estados={activos} />
          </div>
        </section>
        {proximos.length > 0 && (
          <section className="pb-16">
            <div className="container-x">
              <h2 className="mb-4 text-[1.1rem] font-semibold text-navy">Próximamente</h2>
              <ul className="flex flex-wrap gap-2">
                {proximos.map((e) => (
                  <li key={e.slug} className="rounded-full bg-surface px-3.5 py-1.5 text-[0.85rem] text-ink">
                    {e.name}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
