import { escHtml as esc } from "@/lib/email";
import { SITE } from "@/lib/site";

// Correos del panel. Todos comparten la misma plantilla: encabezado con logotipo,
// título, contenido, una acción principal y la explicación de por qué llegó.
// Tablas y estilos en línea porque Gmail y Outlook ignoran casi todo lo demás.

export type Correo = { subject: string; html: string; text: string };

const NAVY = "#011f5b";
const INK = "#475069";
const FUENTE = "font-family:Helvetica,Arial,sans-serif";

const VERDE = "#0f7a41";

function boton(href: string, texto: string, color = NAVY, secundario = false): string {
  return `<a class="b" href="${esc(href)}" style="display:inline-block;border:2px solid ${color};background:${secundario ? "#ffffff" : color};color:${secundario ? color : "#ffffff"};${FUENTE};font-size:15px;font-weight:bold;line-height:20px;padding:10px 18px;border-radius:8px;text-decoration:none;margin:0 8px 8px 0">${esc(texto)}</a>`;
}

const parrafo = (html: string) =>
  `<p style="margin:0 0 16px;${FUENTE};font-size:15px;line-height:23px;color:${INK}">${html}</p>`;

const INICIO_CUERPO = `<tr><td style="padding:24px 24px 12px">`;

/** Marca un correo de muestra para que nadie lo confunda con un lead real. */
export function marcarPrueba(c: Correo): Correo {
  const aviso = "Correo de prueba con datos ficticios. No requiere atención.";
  return {
    subject: `[Prueba] ${c.subject}`,
    html: c.html.replace(
      INICIO_CUERPO,
      () => `<tr><td style="background:#fdf0e6;border-bottom:2px solid #dc7437;padding:11px 24px;${FUENTE};font-size:14px;line-height:20px;font-weight:bold;color:${NAVY}">${aviso}</td></tr>\n${INICIO_CUERPO}`,
    ),
    text: `${aviso}\n\n${c.text}`,
  };
}

function plantilla(o: { titulo: string; resumen: string; cuerpo: string; pie: string }): string {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.titulo)}</title><style>@media (max-width:480px){.b{display:block!important;margin-right:0!important;text-align:center}}</style></head>
<body style="margin:0;padding:0;background:#eceff7">
<div style="display:none;max-height:0;overflow:hidden">${esc(o.resumen)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceff7"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:2px solid #bcc5da;border-radius:14px;border-collapse:separate;overflow:hidden">
<tr><td style="background:${NAVY};padding:18px 24px"><img src="${SITE.url}/img/correo-logo.png" width="122" height="38" alt="Mizar Credit" style="display:block;border:0;color:#ffffff;${FUENTE};font-size:16px;line-height:38px;font-weight:bold"></td></tr>
${INICIO_CUERPO}<h1 style="margin:0 0 12px;${FUENTE};font-size:21px;line-height:28px;color:${NAVY}">${esc(o.titulo)}</h1>${o.cuerpo}</td></tr>
<tr><td style="border-top:2px solid #dde4f0;padding:14px 24px 18px;${FUENTE};font-size:13px;line-height:19px;color:${INK}">${o.pie}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Número para wa.me: a 10 dígitos se les antepone la lada de México. */
function numeroWa(phone: string | null | undefined): string | null {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return d.length === 10 ? `52${d}` : d;
}

export function correoLead(d: {
  id: string;
  nombre: string;
  telefono?: string | null;
  email?: string | null;
  asesor?: string | null;
  /** Por dónde llegó: formulario o chat, y la campaña si la hay. */
  canal: string;
  busca?: string | null;
  mensaje?: string | null;
  /** Etiqueta y valor; los vacíos se omiten. */
  datos: [string, string | null | undefined][];
}): Correo {
  const url = `${SITE.url}/admin/leads/${d.id}`;
  const wa = numeroWa(d.telefono);
  const mensaje = d.mensaje?.trim();
  const enlace = (href: string, v: string) => `<a href="${esc(href)}" style="color:${NAVY}">${esc(v)}</a>`;
  const filas = ([
    ["Teléfono", d.telefono],
    ["Correo", d.email],
    ...d.datos,
    ["Origen", d.canal],
    ["Asesor", d.asesor || "Sin asignar"],
  ] as [string, string | null | undefined][]).filter((f): f is [string, string] => Boolean(f[1]));
  const tabla = filas
    .map(
      ([k, v]) =>
        `<tr><td style="padding:9px 12px 9px 0;border-top:1px solid #dde4f0;${FUENTE};font-size:14px;line-height:20px;color:${INK};vertical-align:top;width:120px">${esc(k)}</td><td style="padding:9px 0;border-top:1px solid #dde4f0;${FUENTE};font-size:15px;line-height:20px;color:${NAVY};font-weight:bold;word-break:break-word">${k === "Teléfono" && wa ? enlace(`tel:+${wa}`, v) : k === "Correo" ? enlace(`mailto:${v}`, v) : esc(v)}</td></tr>`,
    )
    .join("");
  const saludo = encodeURIComponent(`Hola ${d.nombre}, te contactamos de Mizar Credit. Recibimos tus datos en nuestro sitio.`);
  return {
    subject: `Nuevo lead: ${d.nombre}${d.busca ? `, ${d.busca}` : ""}`.replace(/\s+/g, " ").slice(0, 140),
    html: plantilla({
      titulo: `Nuevo lead: ${d.nombre}`,
      resumen: [d.telefono, mensaje].filter(Boolean).join(" · ").slice(0, 160),
      cuerpo: `<div style="margin:0 0 12px">${wa ? boton(`https://wa.me/${wa}?text=${saludo}`, "WhatsApp", VERDE) + boton(`tel:+${wa}`, "Llamar") : ""}${boton(url, "Abrir en el CRM", NAVY, true)}</div>
${mensaje ? `<p style="margin:0 0 16px;padding:12px 14px;background:#eceff7;border-radius:8px;${FUENTE};font-size:15px;line-height:22px;color:${NAVY}">${esc(mensaje).replace(/\n/g, "<br>")}</p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border-bottom:1px solid #dde4f0">${tabla}</table>`,
      pie: `Este aviso puede desactivarse en Configuración, Correos.${d.email ? " La respuesta a este correo se envía directamente al cliente." : ""}`,
    }),
    text: [`Nuevo lead: ${d.nombre}`, "", ...filas.map(([k, v]) => `${k}: ${v}`), d.mensaje ? `\nMensaje: ${d.mensaje}` : "", "", `Abrir en el CRM: ${url}`].join("\n"),
  };
}

export function correoInvitacion(d: { nombre: string; invita: string; link: string; dias: number }): Correo {
  return {
    subject: "Invitación al panel de Mizar Credit",
    html: plantilla({
      titulo: "Tu acceso al panel de Mizar Credit",
      resumen: "Crea tu contraseña para iniciar sesión.",
      cuerpo: `${parrafo(`Hola ${esc(d.nombre)}:`)}${parrafo(`${esc(d.invita)} te dio acceso al panel donde se atienden los leads y las propiedades. Para iniciar sesión, crea tu contraseña:`)}<div style="margin:0 0 12px">${boton(d.link, "Crear mi contraseña")}</div>`,
      pie: `El enlace es personal, se usa una sola vez y vence en ${d.dias} días. Si no esperabas esta invitación, ignora este correo.`,
    }),
    text: `Hola ${d.nombre}:\n\n${d.invita} te dio acceso al panel de Mizar Credit. Crea tu contraseña aquí:\n${d.link}\n\nEl enlace se usa una sola vez y vence en ${d.dias} días.`,
  };
}

export function correoRecuperar(d: { nombre: string; link: string; minutos: number }): Correo {
  return {
    subject: "Crea una contraseña nueva para el panel de Mizar Credit",
    html: plantilla({
      titulo: "Crea una contraseña nueva",
      resumen: `El enlace vence en ${d.minutos} minutos.`,
      cuerpo: `${parrafo(`Hola ${esc(d.nombre)}:`)}${parrafo("Recibimos una solicitud para cambiar la contraseña de tu cuenta en el panel de Mizar Credit.")}<div style="margin:0 0 12px">${boton(d.link, "Crear contraseña nueva")}</div>`,
      pie: `El enlace vence en ${d.minutos} minutos y se usa una sola vez. Si no lo solicitaste, ignora este correo: tu contraseña no ha cambiado.`,
    }),
    text: `Hola ${d.nombre}:\n\nRecibimos una solicitud para cambiar tu contraseña del panel de Mizar Credit. Crea una nueva aquí:\n${d.link}\n\nEl enlace vence en ${d.minutos} minutos y se usa una sola vez. Si no lo solicitaste, ignora este correo.`,
  };
}

export function correoVencidas(d: { nombre: string; tareas: { leadId: string; lead: string; telefono?: string | null; tipo: string; vencio: string }[] }): Correo {
  const n = d.tareas.length;
  const titulo = n === 1 ? "Tienes 1 tarea vencida" : `Tienes ${n} tareas vencidas`;
  const url = `${SITE.url}/admin/tareas`;
  const contacto = (tel?: string | null) => {
    const wa = numeroWa(tel);
    const a = (href: string, x: string, c: string) => `<a href="${href}" style="display:inline-block;padding:10px 18px 10px 0;color:${c};font-weight:bold">${x}</a>`;
    return wa ? `<br>${a(`https://wa.me/${wa}`, "WhatsApp", VERDE)}${a(`tel:+${wa}`, "Llamar", NAVY)}` : "";
  };
  const filas = d.tareas
    .map(
      (t) =>
        `<tr><td style="padding:10px 12px 10px 0;border-top:1px solid #dde4f0;${FUENTE};font-size:15px;line-height:21px;color:${INK}"><a href="${SITE.url}/admin/leads/${esc(t.leadId)}" style="color:${NAVY};font-weight:bold">${esc(t.lead)}</a><br>${esc(t.tipo)}${contacto(t.telefono)}</td><td align="right" style="padding:10px 0;border-top:1px solid #dde4f0;${FUENTE};font-size:14px;line-height:21px;color:#be123c;font-weight:bold;vertical-align:top">${esc(t.vencio)}</td></tr>`,
    )
    .join("");
  return {
    subject: `${titulo} en el CRM de Mizar`,
    html: plantilla({
      titulo,
      resumen: d.tareas.map((t) => t.lead).join(", "),
      cuerpo: `${parrafo(`Hola ${esc(d.nombre)}, los siguientes leads tienen seguimiento pendiente:`)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border-bottom:1px solid #dde4f0">${filas}</table><div style="margin:0 0 12px">${boton(url, "Ver mis tareas")}</div>`,
      pie: "Cada tarea se avisa una sola vez. Este aviso puede desactivarse en Configuración, Correos.",
    }),
    text: `Hola ${d.nombre}, los siguientes leads tienen seguimiento pendiente:\n\n${d.tareas.map((t) => `- ${t.lead}: ${t.tipo} (${t.vencio})`).join("\n")}\n\nVer mis tareas: ${url}`,
  };
}
