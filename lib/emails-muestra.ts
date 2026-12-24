import { correoInvitacion, correoLead, correoRecuperar, correoVencidas, type Correo } from "@/lib/emails";
import { INVITE_DAYS } from "@/lib/crm-invite";
import { RESET_MINUTES } from "@/lib/crm-reset";
import { SITE } from "@/lib/site";

// Los cuatro correos con datos inventados, para verlos y probar el envío sin
// crear leads ni usuarios. Los enlaces llevan a pantallas generales, no a cuentas.
const CERO = "00000000-0000-0000-0000-000000000000";

export const MUESTRAS: { id: string; nombre: string; cuando: string; aQuien: string; correo: Correo }[] = [
  {
    id: "lead",
    nombre: "Nuevo lead",
    cuando: "En cuanto alguien deja sus datos en el sitio o en el chat.",
    aQuien: "Al buzón de ventas y al asesor asignado.",
    correo: correoLead({
      id: CERO,
      nombre: "Andrea Ejemplo",
      telefono: "664 000 0000",
      email: "andrea@example.com",
      asesor: "Asesor de ejemplo",
      canal: "Formulario del sitio · facebook · lotes diciembre",
      busca: "Lotes Los Venados",
      mensaje: "Me interesa un lote en Los Venados. ¿Qué medidas tienen disponibles?",
      datos: [
        ["Perfil", "Compra para vivir"],
        ["Interés", "Terreno con financiamiento"],
        ["Propiedad", "Lotes Los Venados"],
        ["Ubicación", "Tijuana"],
        ["Presupuesto", "Hasta $50,000 USD"],
        ["Forma de pago", "Mensualidades"],
      ],
    }),
  },
  {
    id: "vencidas",
    nombre: "Tareas vencidas",
    cuando: "Una vez al día, si hay tareas que ya pasaron su hora.",
    aQuien: "A quien programó la tarea o al asesor del lead.",
    correo: correoVencidas({
      nombre: "Asesor de ejemplo",
      tareas: [
        { leadId: CERO, lead: "Andrea Ejemplo", telefono: "664 000 0000", tipo: "Llamada", vencio: "23 dic, 10:00 a.m." },
        { leadId: CERO, lead: "Jorge Ejemplo", telefono: "664 000 0000", tipo: "Visita", vencio: "23 dic, 4:30 p.m." },
      ],
    }),
  },
  {
    id: "invitacion",
    nombre: "Invitación",
    cuando: "Al agregar una persona en Usuarios.",
    aQuien: "A la persona invitada.",
    correo: correoInvitacion({ nombre: "Persona de ejemplo", invita: "Ventas Mizar", link: `${SITE.url}/admin/login`, dias: INVITE_DAYS }),
  },
  {
    id: "recuperar",
    nombre: "Contraseña",
    cuando: "Al usar “¿Olvidaste tu contraseña?”.",
    aQuien: "Al dueño de la cuenta.",
    correo: correoRecuperar({ nombre: "Persona de ejemplo", link: `${SITE.url}/admin/login/recuperar`, minutos: RESET_MINUTES }),
  },
];
