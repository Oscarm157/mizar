// Preguntas frecuentes. Las usa el sitio (componente Faq) y el chatbot como base
// de conocimiento, para que ambos digan exactamente lo mismo.
// Las de cesiones vienen textuales del sitio anterior. Las de terrenos y
// desarrollos se redactaron con lo dicho en la reunión del 10 dic 2026.
// TODO(cliente): revisar y completar las de terrenos/desarrollos.

/** `graphic`: gráfico de apoyo que explica la respuesta (ver components/chat/ChatGraphic). */
export type FaqItem = { q: string; a: string; graphic?: "cesion" | "financiamiento" | "mizar" | "plusvalia" };
export type FaqGroup = { key: string; label: string; items: FaqItem[] };

export const FAQ: FaqGroup[] = [
  {
    key: "mizar",
    label: "¿Qué es Mizar?",
    items: [
      {
        q: "¿A qué se dedica Mizar Credit?",
        graphic: "mizar",
        a: "Somos una empresa inmobiliaria con más de 15 años. Tenemos tres líneas: terrenos a mensualidades sin banco, casas con entrega inmediata y cesiones de derechos (propiedades de remate hipotecario, de contado y a menor precio).",
      },
      {
        q: "¿Me van a pedir un anticipo para ver opciones?",
        a: "No. Nunca te solicitamos un pago por adelantado para mostrarte propiedades ni para revisar un expediente.",
      },
      {
        q: "¿Cuánta experiencia tienen?",
        a: "Más de 15 años en el mercado inmobiliario y de carteras hipotecarias, con oficinas en Tijuana y Aguascalientes y propiedades en más de 20 ciudades.",
      },
      {
        q: "Soy broker, ¿puedo trabajar con ustedes?",
        a: "Sí. Compartimos comisión con brokers e inmobiliarias. Regístrate como broker en el formulario o en el chat y un asesor te comparte fichas y condiciones.",
      },
    ],
  },
  {
    key: "terrenos",
    label: "Terrenos y desarrollos",
    items: [
      {
        q: "¿Cómo funciona el financiamiento de los lotes?",
        graphic: "financiamiento",
        a: "El precio del lote es su tamaño en m² por el precio por m². Das 10% de enganche y el resto lo pagas en mensualidades fijas directas con el desarrollador, hasta 120 meses (10 años). Sin buró ni banco de por medio.",
      },
      {
        q: "¿Los lotes tienen escritura?",
        a: "Sí. Los desarrollos que comercializamos tienen la situación legal en orden y no son ejidales. Un asesor te comparte la documentación de cada desarrollo.",
      },
      {
        q: "¿Tienen servicios?",
        a: "Depende del desarrollo. En Los Venados (Tijuana) el desarrollador entrega los lotes urbanizados. En cada ficha se indica qué servicios tiene el terreno.",
      },
      {
        q: "¿Puedo ir a ver el terreno?",
        a: "Claro. Agenda una visita con un asesor por WhatsApp o desde el chat y te acompañamos al desarrollo.",
      },
    ],
  },
  {
    key: "cesiones",
    label: "Cesiones de derechos",
    items: [
      {
        q: "¿Qué son los remates hipotecarios?",
        a: "Son inmuebles que los bancos ponen a la venta, en razón de que presentan morosidad en la deuda, y que está garantizada con la vivienda.",
      },
      {
        q: "¿Qué es una cesión de derechos?",
        graphic: "cesion",
        a: "Es el documento legal, que expide un Notario Público en el que se hace constar que se es dueño de los derechos de cobro, crédito, litigiosos y adjudicatarios del inmueble hipotecado.",
      },
      {
        q: "¿Por qué las propiedades no se pueden ver por dentro?",
        a: "Principalmente porque aún están habitados por los deudores y difícilmente alguien que esté pasando por un tema legal, a sabiendas que puede perder la vivienda, tenga ánimos de mostrar el inmueble por dentro.",
      },
      {
        q: "¿Por qué son operaciones sólo de contado?",
        a: "Esto es en razón de que la vivienda registralmente cuenta con un gravamen, que lo hace inviable para el otorgamiento de algún crédito bancario, o con otras instituciones como lo es el Infonavit o Fovissste.",
      },
      {
        q: "¿Cuánto tiempo tengo que esperar?",
        a: "Cada caso es diferente, se debe tomar en cuenta la etapa procesal, la ciudad donde se lleva el juicio, en promedio si está iniciando el juicio puede demorar de 24 a 30 meses, si ya es un juicio avanzado puede demorar de 10 a 12 meses.",
      },
      {
        q: "¿Cómo sé quién es dueño de los derechos?",
        a: "Quien esté apersonado en el juicio; si aún no existe, quien se acredite con una cesión del banco originador.",
      },
    ],
  },
];
