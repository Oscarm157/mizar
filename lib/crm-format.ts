// El cliente opera en Jalisco. Se formatea todo timestamp en hora del centro de
// México para que el CRM se lea correcto sin importar dónde corra el servidor.
const TZ = "America/Mexico_City";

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

// ---- Entrada y cálculo de fechas en hora de Guadalajara ----
// El servidor puede correr en cualquier huso (hoy, Europa). Sin esto, un
// "09:00" capturado en el CRM se guarda como las 9:00 del servidor, que en
// Guadalajara es otra hora: el desfase real observado fue de 8 horas.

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

/** Desfase de Guadalajara respecto a UTC en ese instante, en milisegundos. */
function mxOffsetMs(d: Date): number {
  const p = mxParts(d);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - d.getTime();
}

/**
 * Interpreta un valor de <input type="datetime-local"> ("2026-08-07T09:00")
 * como hora de Guadalajara y devuelve el instante real.
 */
export function parseMxLocal(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number) as unknown as number[];
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const result = new Date(guess - mxOffsetMs(new Date(guess)));
  return Number.isNaN(result.getTime()) ? null : result;
}

/** Día calendario en Guadalajara ("2026-08-07"), para agrupar y comparar. */
export function mxDayKey(d: Date | string): string {
  const p = mxParts(new Date(d));
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/**
 * Valor para <input type="datetime-local"> a N días de hoy en Guadalajara,
 * a la hora indicada de Guadalajara.
 */
export function mxInputValue(daysFromToday: number, hour = 9, minute = 0): string {
  const p = mxParts(new Date());
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day + daysFromToday));
  const y = base.getUTCFullYear();
  const mo = String(base.getUTCMonth() + 1).padStart(2, "0");
  const d = String(base.getUTCDate()).padStart(2, "0");
  return `${y}-${mo}-${d}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Instante en que termina el día de hoy en Guadalajara. */
export function mxEndOfToday(): Date {
  const p = mxParts(new Date());
  const guess = Date.UTC(p.year, p.month - 1, p.day, 23, 59, 59, 999);
  return new Date(guess - mxOffsetMs(new Date(guess)));
}

/** Hora actual de Guadalajara para mostrar como referencia ("14:35"). */
const clockFmt = new Intl.DateTimeFormat("es-MX", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
export function mxClock(d: Date = new Date()): string {
  return clockFmt.format(d);
}
