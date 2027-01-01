// El cliente opera en Jalisco. Se formatea todo timestamp en hora del centro de
// México para que el CRM se lea correcto sin importar dónde corra el servidor.
const TZ = "America/Tijuana";

const dt = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TZ,
});

const dtTime = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: TZ,
});

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return dt.format(new Date(d));
}

export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return dtTime.format(new Date(d));
}

// ---- Entrada y cálculo de fechas en hora de Tijuana ----
// El servidor puede correr en cualquier huso (hoy, Europa). Sin esto, un
// "09:00" capturado en el CRM se guarda como las 9:00 del servidor, que en
// Tijuana es otra hora: el desfase real observado fue de 8 horas.

const partsFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  hour12: false,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function mxParts(d: Date) {
  const map: Record<string, string> = {};
  for (const p of partsFmt.formatToParts(d)) map[p.type] = p.value;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    // A las 24 horas el formateador devuelve "24"; se normaliza a 0.
    hour: Number(map.hour) % 24,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

/** Desfase de Tijuana respecto a UTC en ese instante, en milisegundos. */
function mxOffsetMs(d: Date): number {
  const p = mxParts(d);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - d.getTime();
}

/**
 * Interpreta un valor de <input type="datetime-local"> ("2026-08-07T09:00")
 * como hora de Tijuana y devuelve el instante real.
 */
export function parseMxLocal(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as unknown as number[];
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const result = new Date(guess - mxOffsetMs(new Date(guess)));
  return Number.isNaN(result.getTime()) ? null : result;
}

/** Día calendario en Tijuana ("2026-08-07"), para agrupar y comparar. */
export function mxDayKey(d: Date | string): string {
  const p = mxParts(new Date(d));
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/**
 * Valor para <input type="datetime-local"> a N días de hoy en Tijuana,
 * a la hora indicada de Tijuana.
 */
export function mxInputValue(daysFromToday: number, hour = 9, minute = 0): string {
  const p = mxParts(new Date());
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day + daysFromToday));
  const y = base.getUTCFullYear();
  const mo = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${d}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Instante en que termina el día de hoy en Tijuana. */
export function mxEndOfToday(): Date {
  const p = mxParts(new Date());
  const guess = Date.UTC(p.year, p.month - 1, p.day, 23, 59, 59, 999);
  return new Date(guess - mxOffsetMs(new Date(guess)));
}

/** Hora actual de Tijuana para mostrar como referencia ("14:35"). */
const clockFmt = new Intl.DateTimeFormat("es-MX", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
export function mxClock(d: Date = new Date()): string {
  return clockFmt.format(d);
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** "26 dic", con el año solo si no es el actual. */
export function fmtDiaMes(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const p = mxParts(new Date(d));
  const anio = p.year === mxParts(new Date()).year ? "" : ` ${p.year}`;
  return `${p.day} ${MESES[p.month - 1]}${anio}`;
}

/** Cuándo toca una tarea, con palabras: "Hoy a las 6:00 p.m.", "Venció hace 2 días". */
export function fmtVence(d: Date | string, corto = false): string {
  const f = new Date(d);
  const ahora = new Date();
  const p = mxParts(f);
  const h = mxParts(ahora);
  const dia = Date.UTC(p.year, p.month - 1, p.day);
  const faltan = Math.round((dia - Date.UTC(h.year, h.month - 1, h.day)) / 86_400_000);
  const h12 = p.hour % 12 || 12;
  // Espacio duro para que la hora no se parta en dos renglones.
  const reloj = `${h12}:${String(p.minute).padStart(2, "0")}\u00a0${p.hour < 12 ? "a.m." : "p.m."}`;
  const hora = corto ? reloj : `${h12 === 1 ? "a la" : "a las"} ${reloj}`;
  const sep = corto ? ", " : " ";
  if (f.getTime() < ahora.getTime()) {
    if (corto && faltan !== -1) return faltan === 0 ? "Venció hoy" : `Venció el ${fmtDiaMes(f)}`;
    if (faltan === 0) return `Venció hoy, ${reloj}`;
    return faltan === -1 ? "Venció ayer" : `Venció hace ${-faltan} días`;
  }
  if (faltan === 0) return `Hoy${sep}${hora}`;
  if (faltan === 1) return `Mañana${sep}${hora}`;
  if (faltan < 7) return `${DIAS[new Date(dia).getUTCDay()]}${sep}${hora}`;
  // El año solo hace falta si la fecha está lejos.
  return `${corto ? "" : "El "}${faltan < 300 ? fmtDiaMes(f).replace(/ \d{4}$/, "") : fmtDiaMes(f)}${sep}${hora}`;
}
