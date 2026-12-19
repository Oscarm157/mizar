import { unstable_cache } from "next/cache";
import { FAQ } from "@/lib/faq";
import { CONTACT } from "@/lib/contact";
import { getActiveEstados, getProperties } from "@/lib/properties";
import {
  CATEGORIAS,
  categoriaInfo,
  formatM2,
  formatMoney,
  monthlyPayment,
  priceLabel,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";

// Base de conocimiento del chatbot armada con los mismos datos que pinta el sitio
// (inventario publicado, FAQ, contacto). Se cachea y se invalida con la etiqueta
// del catálogo, así el bot no inventa y el prompt cacheado de Anthropic se reusa.

function line(p: Property): string {
  const bits = [
    `${p.title} (${categoriaInfo[p.categoria].short}, ${p.city}, ${stateName(p.estado)})`,
    priceLabel(p),
    p.precioM2 && !p.precio ? `${formatMoney(p.precioM2, p.moneda)}/m²` : "",
    p.terrenoM2 ? `terreno ${formatM2(p.terrenoM2)}` : "",
    p.construccionM2 ? `construcción ${formatM2(p.construccionM2)}` : "",
    p.recamaras ? `${p.recamaras} rec` : "",
    p.descuentoPct ? `${p.descuentoPct}% de descuento sobre valor estimado` : "",
    p.etapaLegal ? p.etapaLegal : "",
    p.financiamiento ? `enganche ${p.enganchePct ?? 10}%, ${p.plazoMeses ?? 120} meses` : "",
    monthlyPayment(p) ? `mensualidad aprox. ${formatMoney(Math.round(monthlyPayment(p)!), p.moneda)}` : "",
    `ficha: /propiedades/${p.slug}`,
  ];
  return `- ${bits.filter(Boolean).join("; ")}`;
}

export const buildKnowledge = unstable_cache(
  async (): Promise<string> => {
    const [props, estados] = await Promise.all([getProperties(), getActiveEstados()]);

    const catalogo = CATEGORIAS.map((c) => {
      const items = props.filter((p) => p.categoria === c.value);
      if (!items.length) return `### ${c.label} (${c.href})\nSin inventario publicado por ahora.`;
      return `### ${c.label} (${c.href}), ${items.length} publicadas\n${c.tagline}\n${items.slice(0, 40).map(line).join("\n")}`;
    }).join("\n\n");

    const faq = FAQ.map((g) => `### ${g.label}\n${g.items.map((i) => `P: ${i.q}\nR: ${i.a}`).join("\n")}`).join("\n\n");

    return [
      "## Empresa",
      "Mizar Credit (antes Mizar Administradora de Carteras). Oficinas en Tijuana (Torela Corporativo, Blvd. Agua Caliente 9955, Piso 5) y Aguascalientes (Sierra del Humo 214, Bosques del Prado Sur).",
      "Si preguntan qué es Mizar (¿son de remates?, ¿son desarrolladora?): Mizar Credit vende terrenos con financiamiento directo, sin banco ni intereses (hoy su producto principal es Los Venados en Tijuana), y comercializa propiedades con descuento en todo México: casas con entrega inmediata, desarrollos y, en segundo plano, cesiones de derechos. También trabaja con brokers aliados (comisión compartida por operación cerrada; el esquema lo explica un asesor) y con dueños de terrenos que quieren venderlos o aportarlos a un desarrollo: en esos casos pide datos del terreno (ubicación, m², papeles) y canaliza a un asesor. Explícalo en una o dos frases, sin rodeos.",
      `Correo: ${CONTACT.email}. Horario: ${CONTACT.hours}.`,
      `Estados con propiedades: ${estados.map((e) => e.name).join(", ")}.`,
      "Páginas útiles: /propiedades (buscador con todo el inventario), /top (destacadas), /calculadora (enganche y mensualidad), /estados (por estado), /contacto.",
      "## Catálogo publicado",
      catalogo,
      "## Preguntas frecuentes",
      faq,
    ].join("\n\n");
  },
  ["chat-knowledge"],
  { tags: ["catalogo"], revalidate: 600 }
);
