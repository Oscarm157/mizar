// Tipos y opciones de la configuración del CRM (sin acceso a base: se usan también en el cliente).
export type ModoAsignacion = "manual" | "persona" | "turnos" | "equilibrado" | "aleatorio";

export type CrmConfig = {
  asignacion: {
    modo: ModoAsignacion;
    /** Modo "persona": quien recibe todos los leads y luego los reparte. */
    personaId: string | null;
    /** Quienes entran al reparto automático (turnos, equilibrado, aleatorio). */
    participantes: string[];
    /** Último que recibió un lead en modo "turnos". */
    ultimoTurno: string | null;
  };
  /** Reglas por zona: tienen prioridad sobre el reparto general. */
  zonas: { texto: string; userId: string }[];
  tareaAuto: { activa: boolean; horas: number };
};

export const CRM_CONFIG_DEFAULT: CrmConfig = {
  asignacion: { modo: "manual", personaId: null, participantes: [], ultimoTurno: null },
  zonas: [],
  tareaAuto: { activa: true, horas: 24 },
};

export const MODOS: { value: ModoAsignacion; label: string; hint: string }[] = [
  { value: "manual", label: "Manual", hint: "El lead llega sin asesor y un administrador lo asigna." },
  { value: "persona", label: "Todo a una persona", hint: "Todos los leads llegan a una persona, que los atiende o los reparte." },
  { value: "turnos", label: "Por turnos", hint: "Uno para cada asesor, en orden, y vuelve a empezar." },
  { value: "equilibrado", label: "Equilibrado", hint: "Se asigna a quien tenga menos leads abiertos en ese momento." },
  { value: "aleatorio", label: "Al azar", hint: "Se elige un asesor al azar entre los que participan." },
];

