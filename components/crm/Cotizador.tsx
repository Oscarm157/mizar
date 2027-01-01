"use client";

import { PageHeader } from "@/components/crm/PageShell";
import { CampoNumero } from "@/components/crm/CampoNumero";
import { HojaCotizacion, usd, usd0, valorFuturo, type DatosCotizacion } from "@/components/crm/HojaCotizacion";
import { igual, PersonalizarPdf } from "@/components/crm/PersonalizarPdf";
import type { PdfConfig } from "@/lib/cotizacion-pdf";
import { useMemo, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import { LOTES_LOS_VENADOS } from "@/lib/los-venados";

// Cotizador para el equipo: el lote exacto del plano de Los Venados, con su
// medida real. La calculadora pública solo ofrece tamaños típicos para no
// confundir al visitante; aquí se cotiza lo real, ya con el cliente enfrente.

const PRECIO = { habitacional: 250, comercial: 350 };
const PLAZOS = [12, 24, 36, 48, 60, 72, 84, 96, 108, 120];

export default function Cotizador({ asesor: asesorSesion, pdf, esAdmin }: { asesor?: string; pdf: PdfConfig; esAdmin: boolean }) {
  const manzanas = useMemo(() => [...new Set(LOTES_LOS_VENADOS.map((l) => l.manzana))].sort((a, b) => a - b), []);
  const [manzana, setManzana] = useState(manzanas[0]);
  const lotes = useMemo(
    () => LOTES_LOS_VENADOS.filter((l) => l.manzana === manzana).sort((a, b) => a.lote - b.lote),
    [manzana],
  );
  const [loteNum, setLoteNum] = useState(lotes[0]?.lote ?? 1);
  const lote = lotes.find((l) => l.lote === loteNum) ?? lotes[0];
  const comercial = manzana === 1;
  const [precioM2, setPrecioM2] = useState<number | null>(null);
  const precio = precioM2 ?? (comercial ? PRECIO.comercial : PRECIO.habitacional);
  const [enganchePct, setEnganchePct] = useState(10);
  const [plazo, setPlazo] = useState(120);
  const [cliente, setCliente] = useState("");
  // Por defecto, quien tiene la sesión abierta; se puede cambiar antes de generar el PDF.
  const [asesor, setAsesor] = useState(asesorSesion ?? "");
  const [copiado, setCopiado] = useState(false);
  // Secciones de la hoja: abre con el diseño del equipo y se ajusta por cotización.
  const [cfg, setCfg] = useState(pdf);
  const [base, setBase] = useState(pdf);
  const [excede, setExcede] = useState(false);

  const total = lote.m2 * precio;
  const enganche = total * (enganchePct / 100);
  const saldo = total - enganche;
  const mensualidad = saldo / plazo;
  const plusvalia = cfg.plusvalia.pct;
  const conPlusvalia = cfg.plusvalia.activa && plusvalia > 0;
  const valor10 = valorFuturo(total, plusvalia, 10);
  const fecha = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

  const datos: DatosCotizacion = { fecha, cliente, asesor, manzana, lote: lote.lote, m2: lote.m2, comercial, precio, total, enganchePct, enganche, saldo, plazo, mensualidad };

  const texto = [
    `Cotización Los Venados, Tijuana${cliente ? ` para ${cliente}` : ""}`,
    `Manzana ${manzana}, lote ${lote.lote} (${comercial ? "comercial" : "habitacional"})`,
    `Superficie: ${lote.m2} m²`,
    `Precio por m²: ${usd(precio)}`,
    `Precio total: ${usd(total)}`,
    `Enganche (${enganchePct}%): ${usd(enganche)}`,
    `Saldo: ${usd(saldo)}`,
    `${plazo} mensualidades sin intereses de ${usd(mensualidad)}`,
    conPlusvalia
      ? `Valor estimado en 10 años: ${usd0(valor10)} (calculado con ${plusvalia}% de plusvalía al año; es una estimación, no una garantía)`
      : "",
    `Cotización informativa, sujeta a disponibilidad del lote.`,
  ]
    .filter(Boolean)
    .join("\n");

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  const campo = "mb-1.5 block text-[13px] font-semibold text-navy";

  return (
    <>
    <div className="container-v py-6 print:hidden">
      <PageHeader
        title="Cotizador de Los Venados"
        description="Cotiza el lote exacto del plano, con su medida real. Esta herramienta no indica disponibilidad: confírmala antes de apartar."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="flex flex-col">
        <div className="flex flex-1 flex-col justify-between gap-4 rounded-2xl border-2 border-line bg-white p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={campo}>Cliente (opcional)</span>
              <input className="vt-input h-11" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Ej.: Juan Pérez" />
            </label>
            <label className="block">
              <span className={campo}>Asesor que cotiza</span>
              <input className="vt-input h-11" value={asesor} onChange={(e) => setAsesor(e.target.value)} placeholder="Ej.: Ana López" />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={campo}>Manzana</span>
              <select
                className="vt-input h-11"
                value={manzana}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setManzana(m);
                  setLoteNum(Math.min(...LOTES_LOS_VENADOS.filter((l) => l.manzana === m).map((l) => l.lote)));
                  setPrecioM2(null);
                }}
              >
                {manzanas.map((m) => (
                  <option key={m} value={m}>
                    Manzana {m}
                    {m === 1 ? " (comercial)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={campo}>Lote</span>
              <select className="vt-input h-11" value={lote.lote} onChange={(e) => setLoteNum(Number(e.target.value))}>
                {lotes.map((l) => (
                  <option key={l.lote} value={l.lote}>
                    Lote {l.lote} · {l.m2} m²
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 items-end gap-3">
            <label className="block">
              <span className={campo}>Precio por m² (USD)</span>
              <CampoNumero className="vt-input h-11" min={1} step={0.01} value={precio} onChange={setPrecioM2} />
            </label>
            <label className="block">
              <span className={campo}>Enganche (%)</span>
              <CampoNumero className="vt-input h-11" min={0} max={100} value={enganchePct} onChange={setEnganchePct} />
            </label>
          </div>
          <div role="group" aria-label="Plazo en meses">
            <p className={campo}>Plazo (meses)</p>
            <div className="grid grid-cols-5 gap-2">
              {PLAZOS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={plazo === p}
                  onClick={() => setPlazo(p)}
                  className={`h-11 cursor-pointer rounded-lg border-2 text-[14.5px] font-semibold tabular-nums ${plazo === p ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {enganchePct < 10 && <p className="text-[13px] font-medium text-red-600">El enganche mínimo acordado es 10%.</p>}
          {precioM2 !== null && (
            <button type="button" onClick={() => setPrecioM2(null)} className="cursor-pointer text-[13px] font-semibold text-accent-dark underline">
              Volver al precio de lista
            </button>
          )}
        </div>
          {/* Celular: la mensualidad queda a la vista mientras se mueven los campos. */}
          <p className="sticky bottom-0 z-10 -mx-1 mt-3 flex min-h-14 items-center justify-between gap-3 rounded-t-xl bg-navy px-4 py-2 text-[13.5px] text-white lg:hidden">
            {plazo} mensualidades de
            <span className="whitespace-nowrap text-[1.15rem] font-bold tabular-nums">{usd(mensualidad)}</span>
          </p>
        </div>

        <div className="rounded-2xl border-2 border-navy bg-white p-5">
          <p className="text-[13px] font-semibold text-ink">
            Los Venados, Tijuana{cliente ? ` · ${cliente}` : ""}
          </p>
          <p className="mt-1 text-[1.25rem] font-bold text-navy">
            Manzana {manzana}, lote {lote.lote} · {lote.m2} m²
          </p>
          <p className="text-[13px] text-ink">Lote {comercial ? "comercial" : "habitacional"}</p>
          <dl className="mt-4 divide-y-2 divide-line border-y-2 border-line text-[14.5px]">
            {[
              ["Precio por m²", usd(precio)],
              ["Precio total", usd(total)],
              [`Enganche (${enganchePct}%)`, usd(enganche)],
              ["Saldo a mensualidades", usd(saldo)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink">{k}</dt>
                <dd className="whitespace-nowrap font-semibold tabular-nums text-navy">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-ink">{plazo} mensualidades sin intereses de</p>
          <p className="text-[2rem] font-bold leading-tight tabular-nums text-navy">{usd(mensualidad)}</p>
          {conPlusvalia && (
            <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[13px] text-ink">
              Valor estimado en 10 años: <span className="font-bold text-navy">{usd0(valor10)}</span> ({plusvalia}% al año, no es garantía)
            </p>
          )}
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={copiar} className="btn-primary whitespace-nowrap px-3">
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiado ? "Copiada" : "Copiar para WhatsApp"}
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary whitespace-nowrap px-3">
              <Printer className="h-4 w-4 shrink-0" /> Imprimir o guardar PDF
            </button>
          </div>
          {excede && <p role="alert" className="mt-3 text-[14px] font-semibold leading-snug text-[#be123c]">El contenido excede una hoja y se imprimirá en dos. Redúcelo en Personalizar el PDF.</p>}
          {!igual(cfg, base) && (
            <p className="mt-3 flex flex-wrap items-center justify-between gap-x-3 rounded-xl border-2 border-accent-dark px-3 py-1.5 text-[14px] font-semibold text-navy">
              El PDF incluye cambios propios
              <button type="button" onClick={() => setCfg(base)} className="min-h-11 cursor-pointer text-accent-dark underline">
                Volver al predeterminado
              </button>
            </p>
          )}
        </div>
      </div>

      <PersonalizarPdf cfg={cfg} setCfg={setCfg} base={base} setBase={setBase} excede={excede} setExcede={setExcede} esAdmin={esAdmin} datos={datos} />
    </div>

    {/* Hoja de cotización: solo se ve al imprimir o guardar como PDF. */}
    <style>{`
      @media print {
        /* Margen 0 en la página: así el navegador no imprime su encabezado ni su pie
           (fecha, título y la dirección del panel). El margen lo pone la propia hoja. */
        @page { size: letter; margin: 0; }
        html, body { background: #fff !important; }
        body * { visibility: hidden; }
        .cotiz-hoja, .cotiz-hoja * { visibility: visible; }
        .cotiz-hoja { position: absolute; left: 0; top: 0; width: 100%; box-sizing: border-box; padding: 11mm 12mm; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      }
    `}</style>
    <div className="cotiz-hoja hidden text-navy print:block">
      <HojaCotizacion d={datos} cfg={cfg} />
    </div>
    </>
  );
}
