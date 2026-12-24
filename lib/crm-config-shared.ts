// Tipos y opciones de la configuración del CRM (sin acceso a base: se usan también en el cliente).
export type ModoAsignacion = "manual" | "persona" | "turnos" | "equilibrado" | "aleatorio";

export type CrmConfig = {
  asignacion: {
    modo: ModoAsignacion;
    /** Último modo automático, para recuperarlo al encender la regla de nuevo. */
    previo: ModoAsignacion | null;
    /** Modo "persona": quien recibe todos los leads y luego los reparte. */
    personaId: string | null;
    /** Quienes entran al reparto automático (turnos, equilibrado, aleatorio). */
    participantes: string[];
    /** Último que recibió un lead en modo "turnos". */
    ultimoTurno: string | null;
  };
  /** Reglas por zona: tienen prioridad sobre el reparto general. */
  zonas: { texto: string; userId: string; activa: boolean }[];
  tareaAuto: { activa: boolean; horas: number };
  /** Correo a ventas y al asesor asignado por cada lead nuevo. */
  avisoLead: boolean;
  /** Correo diario con las tareas vencidas de cada persona. */
  avisoVencidas: boolean;
  /** Orden del menú lateral y secciones ocultas (claves de MENU_CRM). */
  menu: { orden: string[]; ocultos: string[] };
};

/** Secciones del menú lateral, en su orden inicial. Las fijas no se pueden ocultar. */
export const MENU_CRM: { key: string; label: string; fija?: boolean }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "tareas", label: "Mis tareas" },
  { key: "leads", label: "Leads", fija: true },
  { key: "conversaciones", label: "Chats del bot (IA)" },
  { key: "propiedades", label: "Propiedades", fija: true },
  { key: "cotizador", label: "Cotizador" },
  { key: "configuracion", label: "Configuración", fija: true },
];

/** Claves del menú en el orden guardado; una sección nueva queda al final. */
export function ordenMenu(orden: string[]): string[] {
  const todas = MENU_CRM.map((m) => m.key);
  const validas = [...new Set(orden)].filter((k) => todas.includes(k));
  return [...validas, ...todas.filter((k) => !validas.includes(k))];
}

export const CRM_CONFIG_DEFAULT: CrmConfig = {
  asignacion: { modo: "manual", previo: null, personaId: null, participantes: [], ultimoTurno: null },
  zonas: [],
  tareaAuto: { activa: true, horas: 24 },
  avisoLead: true,
  avisoVencidas: true,
  menu: { orden: [], ocultos: [] },
};

export const MODOS: { value: ModoAsignacion; label: string; hint: string }[] = [
  { value: "manual", label: "Manual", hint: "El lead llega sin asesor y un administrador lo asigna." },
  { value: "persona", label: "Todo a una persona", hint: "Todos los leads llegan a una persona, que los atiende o los reparte." },
  { value: "turnos", label: "Por turnos", hint: "Uno para cada asesor, en orden, y vuelve a empezar." },
  { value: "equilibrado", label: "Equilibrado", hint: "Se asigna a quien tenga menos leads abiertos en ese momento." },
  { value: "aleatorio", label: "Al azar", hint: "Se elige un asesor al azar entre los que participan." },
];

