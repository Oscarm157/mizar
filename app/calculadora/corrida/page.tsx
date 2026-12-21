import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import PrintButton from "./PrintButton";
import { formatMoney, type Moneda } from "@/components/propiedades/data";
import { getContact } from "@/lib/site-contact";

// Corrida imprimible (reunión 10 dic 2026: "toda esta proyección en algún PDF
// que se pueda autogenerar"). Se abre después de dejar datos en la calculadora
// y se guarda como PDF con el diálogo de impresión del navegador.
export const metadata: Metadata = {
  title: "Tu plan de pagos",
  robots: { index: false, follow: false },
};

type Params = Record<string, string | string[] | undefined>;

const num = (v: string | string[] | undefined, def: number, min: number, max: number) => {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const str = (v: string | string[] | undefined, def: string) =>
  (Array.isArray(v) ? v[0] : v)?.slice(0, 80) || def;

export default async function Corrida({ searchParams }: { searchParams: Promise<Params> }) {
  const [sp, contact] = await Promise.all([searchParams, getContact()]);
  const moneda: Moneda = sp.mon === "MXN" ? "MXN" : "USD";
  const titulo = str(sp.t, "Los Venados");
  const tipo = str(sp.tipo, "");
  const fijo = sp.total ? num(sp.total, 0, 1, 1e10) : null;
  const m2 = num(sp.m2, 160, 1, 100000);
  const precioM2 = num(sp.p, 250, 1, 1e6);
  const enganchePct = num(sp.e, 10, 0, 100);
  const plazo = Math.round(num(sp.n, 120, 1, 360));
  const plusvalia = num(sp.pv, 4, 0, 30);

  const total = fijo ?? m2 * precioM2;
  const enganche = total * (enganchePct / 100);
  const saldo = total - enganche;
  const mensualidad = saldo / plazo;
  // La tabla llega solo hasta el plazo elegido.
  const anios = Math.max(1, Math.ceil(plazo / 12));
  const fmt = (n: number) => formatMoney(Math.round(n), moneda);
  const hoy = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Tijuana" });

  const filas = Array.from({ length: anios }, (_, i) => {
    const año = i + 1;
    const meses = Math.min(plazo, año * 12);
    const pagado = enganche + mensualidad * meses;
    const valor = total * Math.pow(1 + plusvalia / 100, año);
    return { año, pagado, pendiente: Math.max(0, total - pagado), valor, ganancia: valor - total };
  });

  const resumen: [string, string][] = [
    ...(fijo
      ? []
      : ([
          ["Lote", `${tipo ? `${tipo}, ` : ""}${m2} m²`],
          ["Precio por m²", fmt(precioM2)],
        ] as [string, string][])),
    ["Precio total", fmt(total)],
    [`Enganche (${enganchePct}%)`, fmt(enganche)],
    ["Saldo a financiar", fmt(saldo)],
    ["Mensualidad", `${fmt(mensualidad)} × ${plazo} meses`],
    ["Intereses", "Ninguno"],
  ];

  return (
    <main className="min-h-screen bg-surface py-8 print:bg-white print:py-0">
      <style>{`
        @media print {
          @page { size: letter; margin: 14mm; }
          body * { visibility: hidden; }
          #corrida, #corrida * { visibility: visible; }
          #corrida { position: absolute; inset: 0 auto auto 0; width: 100%; }
        }
      `}</style>
      <div className="mx-auto max-w-3xl px-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href="/calculadora" className="text-[0.9rem] font-medium text-navy hover:underline">
            ← Volver a la calculadora
          </Link>
          <PrintButton />
        </div>

        <article id="corrida" className="rounded-2xl bg-white p-6 text-navy ring-1 ring-line sm:p-10 print:rounded-none print:p-0 print:ring-0">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
            <Logo />
            <div className="text-right text-[0.82rem] text-ink">
              <p>Desglose del plan de pagos</p>
              <p>{hoy}</p>
            </div>
          </header>

          <h1 className="mt-6 font-display text-[1.7rem] font-bold leading-tight tracking-tight">{titulo}</h1>
          <p className="mt-1 text-[0.95rem] text-ink">Financiamiento directo con el desarrollador, sin banco y sin intereses.</p>

          <dl className="mt-6 grid gap-x-10 print:mt-4 sm:grid-cols-2 print:grid-cols-2">
            {resumen.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5 text-[0.95rem]">
                <dt className="text-ink">{k}</dt>
                <dd className="text-right font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-9 text-[1.1rem] print:mt-6 font-bold">Pagos y plusvalía año por año</h2>
          <p className="mt-1 text-[0.85rem] text-ink">
            La plusvalía es lo que sube de valor tu terreno con los años. Esta proyección usa {plusvalia}% anual, una
            estimación conservadora; no es una garantía.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[32rem] text-[0.88rem] tabular-nums">
              <thead>
                <tr className="border-b-2 border-navy text-left">
                  <th className="py-2 pr-3 font-semibold">Año</th>
                  <th className="py-2 pr-3 text-right font-semibold">Pagado a la fecha</th>
                  <th className="py-2 pr-3 text-right font-semibold">Saldo pendiente</th>
                  <th className="py-2 pr-3 text-right font-semibold">Valor estimado</th>
                  <th className="py-2 text-right font-semibold">Plusvalía</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.año} className="border-b border-line">
                    <td className="py-2 pr-3 print:py-1.5">{f.año}</td>
                    <td className="py-2 pr-3 text-right print:py-1.5">{fmt(f.pagado)}</td>
                    <td className="py-2 pr-3 text-right print:py-1.5">
                      {fmt(f.pendiente)}
                    </td>
                    <td className="py-2 pr-3 text-right font-semibold print:py-1.5">{fmt(f.valor)}</td>
                    <td className="py-2 text-right font-semibold text-accent print:py-1.5">+{fmt(f.ganancia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <footer className="mt-8 border-t border-line pt-5 print:mt-5 print:pt-3 text-[0.8rem] leading-relaxed text-ink">
            <p>
              Ejercicio ilustrativo. Precios, disponibilidad y condiciones los confirma un asesor de Mizar Credit antes de
              apartar.
            </p>
            <p className="mt-2 font-medium text-navy">
              {contact.phoneDisplay} · {contact.email} · Oficinas en Tijuana y Aguascalientes
            </p>
          </footer>
        </article>
      </div>
    </main>
  );
}
