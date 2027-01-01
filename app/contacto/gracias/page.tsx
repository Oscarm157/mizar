import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import { CATEGORIAS } from "@/components/propiedades/data";

export const metadata: Metadata = {
  title: "¡Gracias!",
  robots: { index: false },
};

// Página de conversión (sirve como objetivo en GA/Meta). Invita a seguir
// navegando mientras el asesor contacta.
export default function GraciasPage() {
  return (
    <>
      <Navbar />
      <main className="pt-16 lg:pt-[4.5rem]">
        <section className="container-x py-16 text-center sm:py-24">
          <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
          <h1 className="mt-5 font-display text-[2rem] font-bold tracking-tight text-navy sm:text-[2.6rem]">
            Gracias. Recibimos tus datos
          </h1>
          <p className="mx-auto mt-3 max-w-md text-ink">
            Un asesor de Mizar Credit te contactará a la brevedad. Mientras tanto, puedes consultar:
          </p>
          <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
            {CATEGORIAS.slice(0, 4).map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="rounded-2xl border border-line bg-white p-4 text-left transition-colors hover:border-violet/40"
              >
                <p className="font-semibold text-navy">{c.label}</p>
                <p className="mt-1 text-[0.85rem] text-ink">{c.tagline}</p>
              </Link>
            ))}
          </div>
          <Link href="/calculadora" className="btn-accent mt-8">
            Calcular mi mensualidad
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
