const mxn = new Intl.NumberFormat("es-MX");

// Dinero en pesos, entero con separadores de miles: $1,250,000
export function fmtMoney(n: number): string {
  return `$${mxn.format(Math.round(n))}`;
}
