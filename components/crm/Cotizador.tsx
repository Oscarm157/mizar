"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import { LOTES_LOS_VENADOS } from "@/lib/los-venados";

// Cotizador para el equipo: el lote exacto del plano de Los Venados, con su
// medida real. La calculadora pública solo ofrece tamaños típicos para no
// confundir al visitante; aquí se cotiza lo real, ya con el cliente enfrente.

const PRECIO = { habitacional: 250, comercial: 350 };
const PLAZOS = [12, 24, 36, 48, 60, 72, 84, 96, 108, 120];
const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

export default function Cotizador() {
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
  const [copiado, setCopiado] = useState(false);

  const total = lote.m2 * precio;
  const enganche = total * (enganchePct / 100);
  const saldo = total - enganche;
  const mensualidad = saldo / plazo;

  const texto = [
    `Cotización Los Venados, Tijuana${cliente ? ` para ${cliente}` : ""}`,
    `Manzana ${manzana}, lote ${lote.lote} (${comercial ? "comercial" : "habitacional"})`,
    `Superficie: ${lote.m2} m²`,
    `Precio por m²: ${usd(precio)}`,
    `Precio total: ${usd(total)}`,
    `Enganche (${enganchePct}%): ${usd(enganche)}`,
    `Saldo: ${usd(saldo)}`,
    `${plazo} mensualidades sin intereses de ${usd(mensualidad)}`,
    `Cotización informativa, sujeta a disponibilidad del lote.`,
  ].join("\n");

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  const campo = "mb-1.5 block text-[13px] font-semibold text-navy";

  return (
    <div className="mx-auto max-w-5xl p-4 sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-navy">Cotizador de Los Venados</h1>
      <p className="mt-1 text-[14px] text-ink">
        Cotiza el lote exacto del plano, con su medida real. La disponibilidad no se lleva aquí: confírmala antes de apartar.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border-2 border-line bg-white p-5 print:hidden">
          <label className="block">
            <span className={campo}>Cliente (opcional)</span>
            <input className="vt-input" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del cliente" />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={campo}>Manzana</span>
              <select
                className="vt-input"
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
              <select className="vt-input" value={lote.lote} onChange={(e) => setLoteNum(Number(e.target.value))}>
                {lotes.map((l) => (
                  <option key={l.lote} value={l.lote}>
                    Lote {l.lote} · {l.m2} m²
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-3 items-end gap-3">
            <label className="block">
              <span className={campo}>Precio por m² (USD)</span>
              <input
                className="vt-input"
                type="number"
                min={1}
                value={precio}
                onChange={(e) => setPrecioM2(Math.max(1, Number(e.target.value) || 0))}
              />
            </label>
            <label className="block">
              <span className={campo}>Enganche (%)</span>
              <input
                className="vt-input"
                type="number"
                min={10}
                max={100}
                value={enganchePct}
                onChange={(e) => setEnganchePct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              />
            </label>
            <label className="block">
              <span className={campo}>Plazo</span>
              <select className="vt-input" value={plazo} onChange={(e) => setPlazo(Number(e.target.value))}>
                {PLAZOS.map((p) => (
                  <option key={p} value={p}>
                    {p} meses
                  </option>
                ))}
              </select>
            </label>
          </div>
          {enganchePct < 10 && <p className="text-[13px] font-medium text-red-600">El enganche mínimo acordado es 10%.</p>}
          {precioM2 !== null && (
            <button type="button" onClick={() => setPrecioM2(null)} className="cursor-pointer text-[13px] font-semibold text-accent-dark underline">
              Volver al precio de lista
            </button>
          )}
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
                <dd className="font-semibold tabular-nums text-navy">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[13px] text-ink">{plazo} mensualidades sin intereses de</p>
          <p className="text-[2rem] font-bold leading-tight tabular-nums text-navy">{usd(mensualidad)}</p>
          <div className="mt-5 flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={copiar} className="btn-primary btn-sm">
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiado ? "Copiada" : "Copiar para WhatsApp"}
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary btn-sm">
              <Printer className="h-4 w-4" /> Imprimir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
