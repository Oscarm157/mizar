// Guía de uso del CRM. El texto vive aquí; las capturas (public/img/guia) y la posición de cada
// número (lib/guia-marcas.json) se generan con scripts/guia-capturas.js sobre datos de ejemplo.
// El orden de `pasos` debe coincidir con el de los selectores del script.
import marcas from "./guia-marcas.json";

export type GuiaRol = "admin" | "agent" | "viewer";
export type GuiaPaso = {
  titulo: string;
  texto: string;
  /** Quién tiene ese control; sin esto, todos. */
  roles?: GuiaRol[];
  /** Dónde va el número respecto a la zona, cuando a la izquierda taparía otro botón. */
  lado?: "arriba" | "derecha" | "abajo";
};
export type GuiaTema = {
  id: string;
  grupo: string;
  titulo: string;
  intro: string;
  /** Pantalla real del CRM; sin ella no se muestra el botón para abrirla. */
  href?: string;
  roles?: GuiaRol[];
  /** Intro para quien solo ve lo que tiene asignado. */
  introAsesor?: string;
  /** Aviso corto debajo de la intro. */
  nota?: string;
  /** Botón para llegar cuando la pantalla no tiene dirección propia. */
  ir?: { href: string; label: string };
  pasos: GuiaPaso[];
};
export type GuiaMarca = { x: number; y: number; w: number; h: number };
export type GuiaImagen = { ancho: number; alto: number; marcas: GuiaMarca[] };

export const GUIA: GuiaTema[] = [
  {
    id: "tareas",
    grupo: "Atender clientes",
    titulo: "Mis tareas",
    intro: "Es la pantalla para empezar el día: a quién hay que llamar, escribir o visitar. Cada lead nuevo llega con su tarea de primer contacto.",
    href: "/admin/tareas",
    pasos: [
      { titulo: "Revisa qué toca hoy", texto: "Las tareas se ordenan por fecha: vencidas, hoy, mañana y próximos días. Las vencidas aparecen primero." },
      { titulo: "Recuerda quién es el lead", texto: "Debajo del nombre ves qué busca, su presupuesto y por qué medio llegó. Haz clic en el nombre para abrir su ficha." },
      { titulo: "Contáctalo desde aquí", texto: "Llamar usa el teléfono de tu equipo. Enviar WhatsApp abre la conversación con ese número." },
      { titulo: "Márcala como hecha", texto: "La tarea sale de tus pendientes y queda registrada en el historial del lead." },
      { titulo: "Cambia a todo el equipo", texto: "Sirve para revisar los pendientes de los demás.", roles: ["admin", "viewer"], lado: "abajo" },
    ],
  },
  {
    id: "leads",
    grupo: "Atender clientes",
    titulo: "Lista de leads",
    intro: "Un lead es una persona que dejó sus datos en el sitio o en el chat de Mariana. Aquí están todos.",
    introAsesor: "Un lead es una persona que dejó sus datos en el sitio o en el chat de Mariana. Aquí están los que tienes asignados.",
    href: "/admin/leads",
    nota: "¿Prefieres verlos por etapa? En el menú, Leads → Kanban muestra estos mismos leads en columnas. Arrastra una tarjeta para cambiarla de etapa.",
    pasos: [
      { titulo: "Busca a una persona", texto: "Por nombre, correo o teléfono. En Filtros puedes acotar la lista por origen y cambiar el orden." },
      { titulo: "Filtra por etapa", texto: "Nuevo, Contactado, En seguimiento, Propuesta, Ganado o Perdido. El número indica cuántos hay en cada una." },
      { titulo: "Abre la ficha", texto: "Haz clic en el nombre para ver sus datos, su conversación y su historial." },
      { titulo: "Mira de dónde llegó", texto: "Formulario o Asesor IA (el chat de Mariana), y el canal: Meta, Google, TikTok, una lona o visita directa." },
      { titulo: "Registra uno a mano", texto: "Para quien llamó o llegó a la oficina y no pasó por el sitio.", roles: ["admin", "agent"] },
    ],
  },
  {
    id: "ficha",
    grupo: "Atender clientes",
    titulo: "Ficha del lead",
    intro: "Ábrela con un clic en el nombre, desde Leads o Mis tareas. Lo que registres aquí lo verá quien continúe la atención.",
    ir: { href: "/admin/leads", label: "Ir a Leads" },
    roles: ["admin", "agent"],
    pasos: [
      { titulo: "Escríbele o llámale", texto: "Los botones usan el número que dejó el lead." },
      { titulo: "Define quién lo atiende", texto: "El lead aparece en la lista y en las tareas de esa persona. Solo un administrador puede cambiarlo.", roles: ["admin"], lado: "arriba" },
      { titulo: "Actualiza la etapa", texto: "Cámbiala cada vez que avance. De aquí salen los números del Dashboard." },
      { titulo: "Programa la siguiente acción", texto: "Elige qué hay que hacer y cuándo. Aparece en Mis tareas, en la fecha que elijas." },
      { titulo: "Anota lo que ya pasó", texto: "En Registrar o anotar escribe lo que hablaron o acordaron, para que no se pierda." },
    ],
  },
  {
    id: "chats",
    grupo: "Atender clientes",
    titulo: "Chats del bot (IA)",
    intro: "Mariana es la asistente con inteligencia artificial del sitio. Aquí quedan todas sus conversaciones, aunque la persona no haya dejado sus datos.",
    href: "/admin/conversaciones",
    roles: ["admin"],
    pasos: [
      { titulo: "Separa las conversaciones", texto: "Con lead: la persona dejó sus datos. Sin lead: solo preguntó." },
      { titulo: "Elige una conversación", texto: "La etiqueta indica si la persona dejó sus datos: Lead registrado o No dejó datos." },
      { titulo: "Lee lo que se habló", texto: "Conviene leerla antes de llamar, para no preguntar lo mismo otra vez." },
      { titulo: "Pasa a su ficha", texto: "Ver el lead abre su ficha para darle seguimiento." },
    ],
  },
  {
    id: "propiedades",
    grupo: "Propiedades y cotizaciones",
    titulo: "Propiedades publicadas",
    intro: "Es el inventario que se muestra en el sitio. Los cambios que guardas aquí se publican en la página.",
    href: "/admin/propiedades",
    roles: ["admin"],
    pasos: [
      { titulo: "Busca una propiedad", texto: "Por nombre, ciudad o estado." },
      { titulo: "Edítala", texto: "Cambia precio, fotos, medidas o descripción. Desde ahí también puedes pasarla a borrador para que deje de mostrarse.", lado: "abajo" },
      { titulo: "Márcala como TOP", texto: "La estrella la coloca en Propiedades TOP, la primera sección de propiedades del inicio.", lado: "arriba" },
      { titulo: "Ábrela en el sitio", texto: "Para confirmar cómo la ve un cliente.", lado: "derecha" },
      { titulo: "Agrega una nueva", texto: "Abre el formulario del siguiente tema." },
    ],
  },
  {
    id: "nueva",
    grupo: "Propiedades y cotizaciones",
    titulo: "Agregar una propiedad",
    intro: "El formulario está dividido en secciones. Con título, pestaña, tipo, estado y ciudad ya puedes guardar un borrador y terminarla después. Si te falta un tipo, como villa o bodega, agrégalo en Tipos de propiedad, debajo de Propiedades.",
    href: "/admin/propiedades/nueva",
    roles: ["admin"],
    pasos: [
      { titulo: "Avanza por secciones", texto: "Toca una para ir directo a ella. El punto cambia de color cuando la sección está completa." },
      { titulo: "Pon el título", texto: "Es el nombre que verá el cliente. En cesiones de derechos no incluyas la dirección exacta." },
      { titulo: "Elige en qué pestaña aparece", texto: "Entregas inmediatas, Desarrollos, Terrenos, Compra-venta o Cesiones de derechos." },
      { titulo: "Sube las fotos", texto: "Arrástralas o haz clic. El logo de Mizar se agrega solo: elige el logotipo o solo el icono y en qué parte va, o desactívalo si tus fotos ya lo traen. La primera será la portada. Haz clic en una foto para verla en grande, elegirla como portada o cambiar su logo." },
      { titulo: "Guarda o publica", texto: "Un borrador solo lo ve el equipo. Al publicar aparece en el sitio. Los botones se activan cuando están los datos obligatorios; arriba se indica cuáles faltan." },
    ],
  },
  {
    id: "excel",
    grupo: "Propiedades y cotizaciones",
    titulo: "Subir propiedades desde Excel",
    intro: "Para dar de alta varias a la vez. Está en el menú, debajo de Propiedades.",
    href: "/admin/propiedades/importar",
    roles: ["admin"],
    pasos: [
      { titulo: "Descarga la plantilla", texto: "Llena un renglón por propiedad. Las columnas naranjas son obligatorias; las azules pueden quedar vacías. Trae una hoja de ejemplo." },
      { titulo: "Sube el archivo", texto: "Acepta Excel (.xlsx) y CSV. Todavía no se guarda nada." },
      { titulo: "Agrega las fotos", texto: "Guarda las fotos de cada propiedad en una carpeta con el mismo nombre que escribiste en Clave de fotos, y elige la carpeta que las contiene a todas. El logo de Mizar se agrega solo; puedes cambiarlo de lugar o desactivarlo. Desde el celular agrégalas con el botón Fotos de cada propiedad." },
      { titulo: "Revisa la lista", texto: "Primero salen las que tienen algo por corregir: cámbialo en el Excel y vuelve a subirlo. Toca las fotos para ver cuáles se acomodaron o quitar alguna.", lado: "arriba" },
      { titulo: "Guarda", texto: "Como borrador solo las ve el equipo. Si eliges Publicar, aparecen en el sitio de inmediato.", lado: "arriba" },
    ],
  },
  {
    id: "cotizador",
    grupo: "Propiedades y cotizaciones",
    titulo: "Cotizador de Los Venados",
    intro: "Prepara la cotización de un lote con su medida real. No indica disponibilidad: confírmala antes de apartar.",
    href: "/admin/cotizador",
    pasos: [
      { titulo: "Escribe el nombre del cliente", texto: "Es opcional. Si lo pones, sale en la hoja." },
      { titulo: "Elige manzana y lote", texto: "La medida y el precio por m² se llenan solos." },
      { titulo: "Ajusta enganche y plazo", texto: "La mensualidad se recalcula al momento." },
      { titulo: "Revisa el resultado", texto: "Precio total, enganche, saldo y mensualidad sin intereses." },
      { titulo: "Envíala", texto: "Copiar para WhatsApp la deja lista para pegar en el chat. También puedes guardarla en PDF. Más abajo, en Personaliza el PDF, cambias la foto y eliges qué secciones lleva." },
    ],
  },
  {
    id: "dashboard",
    grupo: "Administración",
    titulo: "Dashboard",
    intro: "El resumen del negocio: cuántos leads llegan, de dónde y cuántos se cierran.",
    href: "/admin",
    roles: ["admin", "viewer"],
    pasos: [
      { titulo: "Elige el periodo", texto: "Todo el resumen cambia con las fechas que selecciones. También puedes ver un solo agente (asesor) o una sola fuente (origen)." },
      { titulo: "Revisa los totales", texto: "Conversión indica, de los leads cerrados, cuántos se ganaron. El valor depende de que lo captures en cada lead." },
      { titulo: "Compara semanas", texto: "La gráfica muestra cuántos leads llegaron y cuántos se ganaron." },
      { titulo: "Detecta dónde se detienen", texto: "El embudo indica cuántos leads pasan de una etapa a la siguiente." },
    ],
  },
  {
    id: "reparto",
    grupo: "Administración",
    titulo: "Configuración de leads",
    intro: "Está debajo de Leads. Aquí decides a quién se asigna cada lead nuevo y qué tarea se crea. Los correos se apagan o se prueban en Configuración, Correos.",
    href: "/admin/leads/configuracion",
    roles: ["admin"],
    pasos: [
      { titulo: "Enciende o apaga cada regla", texto: "En verde está activa. Si la apagas, deja de aplicarse y la puedes encender después.", lado: "arriba" },
      { titulo: "Elige cómo se reparten los leads", texto: "Con el botón Cambiar: todos a una persona, por turnos, a quien tenga menos leads abiertos o al azar." },
      { titulo: "Agrega reglas por zona", texto: "Por ejemplo, todo lo de Cancún al asesor de esa plaza. Tienen prioridad sobre el reparto general y se pueden eliminar." },
      { titulo: "Decide si se crean tareas", texto: "Cada lead nuevo crea la tarea Primer contacto con un plazo. Puedes cambiar el plazo o apagarla si no la usan." },
      { titulo: "Guarda los cambios", texto: "La barra aparece al mover algo. Los cambios aplican desde el siguiente lead." },
    ],
  },
  {
    id: "usuarios",
    grupo: "Administración",
    titulo: "Dar acceso a una persona",
    intro: "Está en Configuración, sección Usuarios, botón Agregar usuario. Nadie más conoce la contraseña: cada persona elige la suya y, si la olvida, la recupera por correo desde el inicio de sesión. Si el correo no le llega, usa Restablecer contraseña, el ícono de llave junto a su nombre.",
    href: "/admin/usuarios",
    roles: ["admin"],
    pasos: [
      { titulo: "Escribe su nombre y correo", texto: "Con ese correo iniciará sesión." },
      { titulo: "Agrega su WhatsApp", texto: "Es opcional. Se muestra en las propiedades donde sea el asesor." },
      { titulo: "Elige qué puede hacer", texto: "El asesor ve los leads que tiene asignados. El administrador ve todo y cambia las reglas. El lector solo consulta." },
      { titulo: "Crea la invitación", texto: "Se genera un enlace de un solo uso que vence en 7 días. Compártelo únicamente con esa persona: con él define su contraseña." },
    ],
  },
  {
    id: "sitio",
    grupo: "Administración",
    titulo: "Editar textos y fotos del inicio",
    intro: "Permite cambiar los títulos, los textos y las fotos principales del inicio, el teléfono y el correo sin pedir ayuda.",
    roles: ["admin"],
    pasos: [
      { titulo: "Entra con Editar sitio", texto: "Está al final del menú del CRM, en Más opciones. Abre el sitio en modo de edición." },
      { titulo: "Haz clic en un texto", texto: "Los textos con línea punteada se pueden cambiar. Escribe el nuevo y elige Guardar: se publica en ese momento.", lado: "arriba" },
      { titulo: "Cambia una foto", texto: "Pulsa Cambiar foto y elige una imagen horizontal de tu computadora o celular. Las fotos de cada propiedad se cambian en Propiedades." },
      { titulo: "Termina con Listo", texto: "Sale del modo de edición. Los visitantes nunca ven estos botones.", lado: "derecha" },
    ],
  },
];

/** Temas y pasos que corresponden a un rol, con sus marcas alineadas. */
export function guiaPara(rol: GuiaRol): { temas: GuiaTema[]; imagenes: Record<string, GuiaImagen> } {
  const ve = (x: { roles?: GuiaRol[] }) => !x.roles || x.roles.includes(rol);
  const imagenes: Record<string, GuiaImagen> = {};
  const temas = GUIA.filter(ve).map((t) => {
    const img = GUIA_IMAGENES[t.id];
    imagenes[t.id] = { ...img, marcas: img.marcas.filter((_, i) => ve(t.pasos[i])) };
    return { ...t, intro: (rol === "agent" && t.introAsesor) || t.intro, pasos: t.pasos.filter(ve) };
  });
  return { temas, imagenes };
}

export const GUIA_IMAGENES = marcas as Record<string, GuiaImagen>;

/** Tema que corresponde a la pantalla donde está la persona. */
export function temaDePantalla(pathname: string): string | null {
  if (/^\/admin\/leads\/(?!board|kanban|configuracion)[^/]+/.test(pathname)) return "ficha";
  if (pathname.startsWith("/admin/usuarios")) return "usuarios";
  const t = GUIA.filter((g) => g.href && g.href !== "/admin" && pathname.startsWith(g.href)).sort(
    (a, b) => b.href!.length - a.href!.length
  )[0];
  return t?.id ?? null;
}
