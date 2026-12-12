import type { ActivityType, LeadStatus } from "./schema";
import { mxEndOfToday } from "./crm-format";

// Fuente única de los status de lead, compartida por la UI y las server actions.
// Server-safe: sin JSX ni imports de cliente. Los íconos se nombran como string
// (nombre del componente de lucide-react) para que la UI los resuelva.
export const STATUS_ORDER: LeadStatus[] = [
  "new",
  "contacted",
  "following_up",
  "proposal",
  "won",
  "lost",
];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Nuevo",
  contacted: "Contactado",
  following_up: "En seguimiento",
  proposal: "Propuesta",
  won: "Ganado",
  lost: "Perdido",
};

export type StatusMeta = {
  // Color del texto/acento del badge.
  color: string;
  // Fondo suave del badge.
  bg: string;
  // Nombre del ícono de lucide-react.
  icon: string;
};

export const STATUS_META: Record<LeadStatus, StatusMeta> = {
  new: { color: "#2456e6", bg: "#eef3fd", icon: "Sparkles" },
  contacted: { color: "#0e7490", bg: "#ecfeff", icon: "Phone" },
  following_up: { color: "#b45309", bg: "#fff7ed", icon: "Clock" },
  proposal: { color: "#6d28d9", bg: "#f5f3ff", icon: "FileText" },
  won: { color: "#047857", bg: "#ecfdf5", icon: "CircleCheck" },
  lost: { color: "#be123c", bg: "#fff1f2", icon: "CircleX" },
};

// ---- Actividades del lead (llamada, correo, reunión, tarea...) ----

export const ACTIVITY_TYPE_ORDER: ActivityType[] = [
  "llamada",
  "correo_enviado",
  "cotizacion_enviada",
  "seguimiento",
  "reunion_agendada",
  "visita_programada",
  "tarea_pendiente",
];

// La acción por hacer, en infinitivo: el CRM sirve para recordar lo que falta,
// no para levantar acta de lo ya hecho.
export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  llamada: "Llamar",
  correo_enviado: "Enviar correo",
  cotizacion_enviada: "Enviar cotización",
  seguimiento: "Dar seguimiento",
  reunion_agendada: "Reunión",
  visita_programada: "Visita",
  tarea_pendiente: "Tarea",
};

// Cómo se lee una vez completada, para el historial.
export const ACTIVITY_TYPE_DONE_LABELS: Record<ActivityType, string> = {
  llamada: "Llamada realizada",
  correo_enviado: "Correo enviado",
  cotizacion_enviada: "Cotización enviada",
  seguimiento: "Seguimiento realizado",
  reunion_agendada: "Reunión realizada",
  visita_programada: "Visita realizada",
  tarea_pendiente: "Tarea completada",
};

export type DueState = "vencida" | "hoy" | "proxima";

// Una acción programada sin fecha no recuerda nada, así que la fecha es
// obligatoria y siempre cae en uno de estos tres estados. El corte de "hoy" es
// el fin del día en Guadalajara, no en el huso donde corra el servidor.
export function dueState(raw: Date | string): DueState {
  const t = new Date(raw).getTime();
  if (t < Date.now()) return "vencida";
  return t <= mxEndOfToday().getTime() ? "hoy" : "proxima";
}
