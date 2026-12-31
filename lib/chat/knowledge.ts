import { unstable_cache } from "next/cache";
import { FAQ } from "@/lib/faq";
import { CONTACT } from "@/lib/contact";
import { getActiveEstados, getProperties } from "@/lib/properties";
import {
  CATEGORIAS,
  categoriaInfo,
  cuartosLabel,
  formatM2,
  formatMoney,
  monthlyPayment,
  priceLabel,
  nombreTipo,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import { LOTES_LOS_VENADOS } from "@/lib/los-venados";

// Base de conocimiento del chatbot armada con los mismos datos que pinta el sitio
// (inventario publicado, FAQ, contacto). Se cachea y se invalida con la etiqueta
// del catálogo, así el bot no inventa y el prompt cacheado de Anthropic se reusa.

// Datos del plano de lotificación que envió el cliente (lib/los-venados.ts).
function venados(): string {
  const com = LOTES_LOS_VENADOS.filter((l) => l.manzana === 1);
  const hab = LOTES_LOS_VENADOS.filter((l) => l.manzana !== 1);
  const rango = (ls: typeof com) => `${Math.round(Math.min(...ls.map((l) => l.m2)))} a ${Math.round(Math.max(...ls.map((l) => l.m2)))} m²`;
  const tipo = LOTES_LOS_VENADOS.filter((l) => l.m2 === 160).length;
  const porManzana = [...new Set(LOTES_LOS_VENADOS.map((l) => l.manzana))]
    .map((m) => `Manzana ${m}: ${LOTES_LOS_VENADOS.filter((l) => l.manzana === m).map((l) => `L${l.lote} ${l.m2}`).join(", ")}`)
    .join("\n");
  return [
    "Fraccionamiento de lotes en Tijuana, Baja California, sobre el Blvd. 2000, en la zona de la salida a Tecate, cerca de Rancho Casián, a 15 minutos de Plaza Sendero. Ubicación en Google Maps: https://www.google.com/maps?q=32.41572189331055,-116.92540740966797",
    `Son ${LOTES_LOS_VENADOS.length} lotes en 9 manzanas. ${tipo} lotes miden 160 m² (8 × 20 m), que es el lote tipo. No existen lotes más chicos que el menor del plano: no ofrezcas tamaños que no estén en la lista.`,
    `Habitacionales (manzanas 2 a 9): ${hab.length} lotes de ${rango(hab)}, a 250 USD por m². Lote tipo de 160 m²: 40,000 USD, enganche 4,000 USD y 120 mensualidades de 300 USD.`,
    `Comerciales (manzana 1): ${com.length} lotes de ${rango(com)}, a 350 USD por m². Lote de 160 m²: 56,000 USD, enganche 5,600 USD y 120 mensualidades de 420 USD.`,
    "Financiamiento directo: 10% de enganche y el resto hasta en 120 mensualidades fijas, sin intereses, sin banco y sin buró. Terreno con escritura, no es ejido.",
    "La compra va en 4 etapas: 1) Apartado del lote con $1,000 pesos. 2) Enganche del 10%. 3) Financiamiento hasta 120 meses. 4) Liquidación: al terminar de pagar se escritura el terreno a nombre del comprador.",
    "Calles del fraccionamiento: Blvd. Sierra del Venado, Cerrada del Venado, Sendero de los Pinos, Paseo de los Encinos, Paseo Cola Blanca, Mirador de la Sierra, Privada del Cervatillo, Circuito del Ciervo.",
    "Plano con todos los lotes: /propiedades/los-venados (ahí se puede ver y descargar en PDF). Calculadora: /calculadora.",
    "NO sabes qué lotes están vendidos o disponibles: eso lo confirma un asesor. Es un buen motivo para ofrecer que un asesor lo contacte.",
    `Lista de lotes (lote y m²):\n${porManzana}`,
  ].join("\n");
}

function line(p: Property): string {
  const bits = [
    `${p.title} (${nombreTipo(p)}, ${categoriaInfo[p.categoria].short}, ${p.city}, ${stateName(p.estado)})`,
    priceLabel(p),
    p.precioM2 && !p.precio ? `${formatMoney(p.precioM2, p.moneda)}/m²` : "",
    p.terrenoM2 ? `terreno ${formatM2(p.terrenoM2)}` : "",
    p.construccionM2 ? `construcción ${formatM2(p.construccionM2)}` : "",
    p.recamaras ? `${p.recamaras} ${cuartosLabel(p.tipo).varios}` : "",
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
      "Mizar Credit (antes Mizar Administradora de Carteras). Oficina en Tijuana (Torela Corporativo, Blvd. Agua Caliente 9955, Piso 5). Es la única oficina.",
      "Si preguntan qué es Mizar (¿son de remates?, ¿son desarrolladora?): Mizar Credit vende terrenos con financiamiento directo, sin banco ni intereses (hoy su producto principal es Los Venados en Tijuana), y comercializa propiedades con descuento en todo México: casas con entrega inmediata, desarrollos y, en segundo plano, cesiones de derechos. También trabaja con brokers aliados (comisión compartida por operación cerrada; el esquema lo explica un asesor) y con dueños de terrenos que quieren venderlos o aportarlos a un desarrollo: en esos casos pide datos del terreno (ubicación, m², papeles) y canaliza a un asesor. Explícalo en una o dos frases, sin rodeos.",
      `Correo: ${CONTACT.email}. Horario: ${CONTACT.hours}.`,
      `Estados con propiedades: ${estados.map((e) => e.name).join(", ")}.`,
      "Páginas útiles: /propiedades (buscador con todo el inventario), /top (destacadas), /calculadora (enganche y mensualidad), /estados (por estado), /contacto.",
      "## Los Venados (producto principal)",
      venados(),
      "## Catálogo publicado",
      catalogo,
      "## Preguntas frecuentes",
      faq,
    ].join("\n\n");
  },
  ["chat-knowledge-v3"],
  { tags: ["catalogo"], revalidate: 600 }
);
