import type { Metadata } from "next";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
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
  // Los que tienen foto van en tarjeta; los demás en lista, sin cajas vacías.
  // Primero los que tienen inventario publicado; los "Próximamente" al final.
  const conFoto = activos.filter((e) => e.image).sort((a, b) => Number(b.contador > 0) - Number(a.contador > 0));
  const sinFoto = activos.filter((e) => !e.image);
  const proximos = estados.filter((e) => !e.active);
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          title="Propiedades en todo México"
          sub={`Inventario activo en ${activos.length} estados. Elige uno para ver lo disponible.`}
          crumbs={[{ href: "/estados", label: "Estados" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x">
            <EstadosGrid estados={conFoto} />
            {sinFoto.length > 0 && (
              <ul className="mt-6 grid gap-x-8 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
                {sinFoto.map((e) => (
                  <li key={e.slug} className="border-b border-line">
                    <Link href={`/estados/${e.slug}`} className="flex items-center justify-between gap-3 py-4 text-navy hover:text-accent">
                      <span className="font-semibold">{e.name}</span>
                      <span className="flex items-center gap-1 text-[0.9rem] text-ink">
                        {e.contador > 0 ? `${e.contador} ${e.contador === 1 ? "propiedad" : "propiedades"}` : "Ver"}
                        <ChevronRight className="h-4 w-4" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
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
