/** Abre la primera respuesta de Mariana. Lo pone el servidor, no el modelo, para que salga siempre igual y una sola vez. */
export const SALUDO = "¡Hola! Buen día, te escribe Mariana de Mizar.";

/** Quita un saludo propio del modelo al inicio del texto, para no saludar dos veces. */
export function sinSaludo(texto: string): string {
  const t = texto
    .trimStart()
    .replace(/^¡?hola\b[\s,.!]*/i, "")
    .replace(/^¡?(?:buen d[ií]a|buenos d[ií]as|buenas (?:tardes|noches))(?![\p{L}])[\s,.!]*/iu, "")
    .replace(/^(?:soy|te escribe|te saluda) Mariana(?: de Mizar(?: Credit)?)?(?:, (?:la|tu) asistente virtual(?: de Mizar(?: Credit)?)?)?[.!]\s*/i, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
}
