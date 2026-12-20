import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import EstadosOrden from "@/components/site/EstadosOrden";
import { getEstados } from "@/lib/properties";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Propiedades por estado",
  description: "Encuentra lotes, casas y oportunidades de inversión en varios estados de México.",
  alternates: { canonical: "/estados" },
};

export default async function Page() {
  const estados = await getEstados().catch(() => []);
  const activos = estados.filter((e) => e.active);
  // Los que tienen foto van en tarjeta; los demás en lista, sin cajas vacías.
  // El orden (más propiedades o A–Z) lo elige el visitante en EstadosOrden.
  // Solo cuentan como "con inventario" los que anuncian al menos una propiedad;
  // el resto va junto en "Próximamente", sin tarjeta.
  const conInventario = activos.filter((e) => e.contador > 0);
  const proximos = estados.filter((e) => !e.active || e.contador <= 0);
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          title="Propiedades en todo México"
          sub={`Tenemos propiedades en ${conInventario.length} estados. Elige uno para ver lo disponible.`}
          crumbs={[{ href: "/estados", label: "Estados" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x">
            <EstadosOrden conFoto={conInventario} sinFoto={[]} />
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
        <p className="container-x pb-10 text-[0.82rem] text-ink">
          Algunas fotografías provienen de Wikimedia Commons.{" "}
          <Link href="/creditos-fotos" className="font-semibold text-navy underline underline-offset-4">
            Ver créditos
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
