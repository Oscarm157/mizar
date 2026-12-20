import type { Metadata } from "next";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";

export const metadata: Metadata = {
  title: "Créditos de fotografías",
  robots: { index: false, follow: true },
};

// Fotos de estados tomadas de Wikimedia Commons; cada enlace lleva a la página
// de la foto, donde están el autor y la licencia.
const FOTOS: [string, string][] = [
  ["Baja California Sur", "https://commons.wikimedia.org/wiki/File:Land's_Edge_-_panoramio_(1).jpg"],
  ["Chiapas", "https://commons.wikimedia.org/wiki/File:Canon_del_Sumidero,_Chiapas,_Mx_(29462780856).jpg"],
  ["Ciudad de México", "https://commons.wikimedia.org/wiki/File:Ciudad.de.Mexico.City.-_Paseo.Reforma.Skyline_CDMX_2016_(cropped).jpg"],
  ["Colima", "https://commons.wikimedia.org/wiki/File:Volcán_y_Nevado_de_Colima.JPG"],
  ["Durango", "https://commons.wikimedia.org/wiki/File:Panoramica_plaza_de_armas_Durango.jpg"],
  ["Guerrero", "https://commons.wikimedia.org/wiki/File:Santa_Lucia_Bay_in_Acapulco,_Mx.jpg"],
  ["Morelos", "https://commons.wikimedia.org/wiki/File:Cuernavaca_Palacio_Cortes.JPG"],
  ["Nuevo León", "https://commons.wikimedia.org/wiki/File:Cerro_de_La_Silla_y_Faro_del_Comercio_desde_el_aire.jpg"],
  ["Oaxaca", "https://commons.wikimedia.org/wiki/File:Templo_de_Santo_Domingo_de_Guzmán,_Oaxaca-2.jpg"],
  ["Puebla", "https://commons.wikimedia.org/wiki/File:Iglesia_de_los_remedios_1.jpg"],
  ["Tabasco", "https://commons.wikimedia.org/wiki/File:Villahermosa_Panorámica_3.jpg"],
  ["Tamaulipas", "https://commons.wikimedia.org/wiki/File:Edificio_historico_de_la_aduana.jpg"],
  ["Tlaxcala", "https://commons.wikimedia.org/wiki/File:Centro,_Tlaxcala_de_Xicohténcatl,_Tlax.,_Mexico_-_panoramio_(48).jpg"],
];

export default function Page() {
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero title="Créditos de fotografías" sub="Algunas fotos de estados provienen de Wikimedia Commons, bajo licencias libres." crumbs={[{ href: "/estados", label: "Estados" }]} />
        <section className="py-10 sm:py-14">
          <div className="container-x max-w-3xl">
            <p className="text-[1rem] leading-relaxed text-ink">
              En la página de cada foto se indican su autor y su licencia. Las imágenes se recortaron para ajustarlas al formato del sitio.
            </p>
            <ul className="mt-6 divide-y-2 divide-line border-y-2 border-line">
              {FOTOS.map(([estado, url]) => (
                <li key={estado} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
                  <span className="font-semibold text-navy">{estado}</span>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="text-[0.92rem] font-semibold text-accent-dark underline underline-offset-4">
                    Ver foto original, autor y licencia
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
