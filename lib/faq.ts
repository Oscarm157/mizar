// Preguntas frecuentes. Las usa el sitio (componente Faq) y el chatbot como base
// de conocimiento, para que ambos digan exactamente lo mismo.
// Las de cesiones vienen textuales del sitio anterior. Las de terrenos y
// desarrollos se redactaron con lo dicho en la reunión del 10 dic 2026.
// TODO(cliente): revisar y completar las de terrenos/desarrollos. Del sitio anterior faltan
// las respuestas de 10 preguntas de cesiones (pago, entrega, desalojo, amparo...): no se
// inventan porque son afirmaciones legales; las debe dar el cliente.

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
        a: "Somos una empresa inmobiliaria con más de 15 años de experiencia. Tenemos tres líneas: terrenos a mensualidades sin banco, casas con entrega inmediata y cesiones de derechos (propiedades de remate hipotecario, de contado y a menor precio).",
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
      {
        q: "¿Qué son las propiedades TOP?",
        a: "Son las que nuestro equipo considera las mejores opciones de inversión del momento, por su precio, su ubicación o su avance. Las ves marcadas como TOP en el inventario.",
      },
      {
        q: "¿En qué estados tienen propiedades?",
        a: "En varios estados del país. En la sección Propiedades por estado ves cuáles son y cuántas propiedades hay en cada uno.",
      },
      {
        q: "¿Dónde están sus oficinas?",
        a: "En Tijuana (Torela Corporativo, Blvd. Agua Caliente 9955, piso 5) y en Aguascalientes (Sierra del Humo 214, Bosques del Prado Sur). También te atendemos por WhatsApp y por el chat del sitio.",
      },
      {
        q: "¿Cómo empiezo si me interesa una propiedad?",
        a: "Escríbenos por WhatsApp, por el chat con Mariana o deja tus datos en el formulario de la propiedad. Un asesor te contacta, resuelve tus dudas y te explica los pasos según el tipo de propiedad.",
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
        q: "¿Con cuánto aparto un lote en Los Venados?",
        a: "Con $1,000 pesos apartas el lote que elegiste. Después das el 10% de enganche, pagas el resto hasta en 120 mensualidades y, al liquidar, escrituras tu terreno.",
      },
      {
        q: "¿Las mensualidades tienen intereses?",
        a: "No. Son mensualidades fijas sin intereses: lo que queda después del enganche se divide entre el número de meses que elijas, hasta 120.",
      },
      {
        q: "¿Cuánto cuesta un lote en Los Venados?",
        a: "Los lotes habitacionales cuestan 250 USD por m². La mayoría mide 160 m², es decir 40,000 USD: 4,000 USD de enganche y 120 mensualidades de 300 USD. Los lotes comerciales (manzana 1) cuestan 350 USD por m².",
      },
      {
        q: "¿Dónde está Los Venados?",
        a: "En Tijuana, Baja California, sobre el Blvd. 2000, por la salida a Tecate (cerca de Rancho Casián), a 15 minutos de Plaza Sendero. En la ficha del desarrollo está el mapa y el plano con todos los lotes.",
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
      {
        q: "¿Puedo elegir mi lote?",
        a: "Sí. En la ficha de Los Venados está el plano con el tamaño de cada lote. Cuáles siguen disponibles te lo confirma un asesor, porque cambia conforme se van apartando.",
      },
      {
        q: "¿Qué es la plusvalía?",
        a: "Es lo que sube de valor un terreno con los años. La calculadora te muestra una proyección para que te des una idea; es una estimación, no una garantía.",
      },
    ],
  },
  {
    key: "cesiones",
    label: "Cesiones de derechos",
    items: [
      {
        q: "¿Qué son los remates hipotecarios?",
        a: "Son inmuebles que los bancos ponen a la venta porque el crédito hipotecario que garantizan dejó de pagarse.",
      },
      {
        q: "¿Qué es una cesión de derechos?",
        graphic: "cesion",
        a: "Es el documento legal, que expide un Notario Público en el que se hace constar que se es dueño de los derechos de cobro, crédito, litigiosos y adjudicatarios del inmueble hipotecado.",
      },
      {
        q: "¿Por qué las propiedades no se pueden ver por dentro?",
        a: "Porque siguen habitadas por los deudores, que están en un proceso legal y difícilmente permiten el acceso. Se pueden conocer por fuera.",
      },
      {
        q: "¿Por qué son operaciones solo de contado?",
        a: "Porque la vivienda tiene un gravamen registrado, lo que impide obtener un crédito bancario, Infonavit o Fovissste.",
      },
      {
        q: "¿Cuánto tiempo tengo que esperar?",
        a: "Cada caso es diferente, se debe tomar en cuenta la etapa procesal, la ciudad donde se lleva el juicio, en promedio si está iniciando el juicio puede demorar de 24 a 30 meses, si ya es un juicio avanzado puede demorar de 10 a 12 meses.",
      },
      {
        q: "¿Cómo sé quién es dueño de los derechos?",
        a: "Quien esté apersonado en el juicio; si aún no existe, quien se acredite con una cesión del banco originador.",
      },
      {
        q: "¿Por qué cuestan menos que una casa normal?",
        a: "Porque compras los derechos de un inmueble que todavía está en un proceso legal: se paga de contado, no se puede visitar por dentro y hay que esperar a que el juicio termine. Esa espera es lo que se refleja en el precio.",
      },
    ],
  },
];
