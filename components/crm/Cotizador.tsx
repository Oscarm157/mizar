"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import { LOTES_LOS_VENADOS } from "@/lib/los-venados";
import Logo from "@/components/Logo";
import { CONTACT } from "@/lib/contact";

// Cotizador para el equipo: el lote exacto del plano de Los Venados, con su
// medida real. La calculadora pública solo ofrece tamaños típicos para no
// confundir al visitante; aquí se cotiza lo real, ya con el cliente enfrente.

const PRECIO = { habitacional: 250, comercial: 350 };
const PLAZOS = [12, 24, 36, 48, 60, 72, 84, 96, 108, 120];
const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;

const usd0 = (n: number) => `$${Math.round(n).toLocaleString("en-US")} USD`;
const VENTAJAS = [
  ["Terreno con escritura", "Propiedad privada, no es ejido."],
  ["Financiamiento directo", "Sin banco y sin revisión de buró."],
  ["Mensualidades fijas sin intereses", "Pagas lo mismo cada mes, hasta en 120 meses."],
  ["Apartas con 10% de enganche", "El resto se reparte en el plazo que elijas."],
];

export default function Cotizador({ asesor: asesorSesion }: { asesor?: string }) {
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
  const [conPlusvalia, setConPlusvalia] = useState(true);
  const [plusvalia, setPlusvalia] = useState(4);

  const total = lote.m2 * precio;
  const enganche = total * (enganchePct / 100);
  const saldo = total - enganche;
  const mensualidad = saldo / plazo;
  const valorEn = (anios: number) => total * Math.pow(1 + plusvalia / 100, anios);
  const proyeccion = [0, 5, 10].map((a) => ({ a, v: valorEn(a) }));
  const fecha = new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

  const texto = [
    `Cotización Los Venados, Tijuana${cliente ? ` para ${cliente}` : ""}`,
    `Manzana ${manzana}, lote ${lote.lote} (${comercial ? "comercial" : "habitacional"})`,
    `Superficie: ${lote.m2} m²`,
    `Precio por m²: ${usd(precio)}`,
    `Precio total: ${usd(total)}`,
    `Enganche (${enganchePct}%): ${usd(enganche)}`,
    `Saldo: ${usd(saldo)}`,
    `${plazo} mensualidades sin intereses de ${usd(mensualidad)}`,
    conPlusvalia && plusvalia > 0
      ? `Valor estimado en 10 años: ${usd0(valorEn(10))} (calculado con ${plusvalia}% de plusvalía al año; es una estimación, no una garantía)`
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
    <div className="mx-auto max-w-5xl p-4 sm:p-8 print:hidden">
      <h1 className="text-2xl font-bold tracking-tight text-navy">Cotizador de Los Venados</h1>
      <p className="mt-1 text-[14px] text-ink">
        Cotiza el lote exacto del plano, con su medida real. La disponibilidad no se lleva aquí: confírmala antes de apartar.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border-2 border-line bg-white p-5 print:hidden">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={campo}>Cliente (opcional)</span>
              <input className="vt-input" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Nombre del cliente" />
            </label>
            <label className="block">
              <span className={campo}>Asesor que cotiza</span>
              <input className="vt-input" value={asesor} onChange={(e) => setAsesor(e.target.value)} placeholder="Nombre del asesor" />
            </label>
          </div>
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
          <div className="flex flex-wrap items-end gap-3 border-t-2 border-line pt-4">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-semibold text-navy">
              <input type="checkbox" className="h-4 w-4 accent-[#011F5B]" checked={conPlusvalia} onChange={(e) => setConPlusvalia(e.target.checked)} />
              Incluir plusvalía proyectada
            </label>
            {conPlusvalia && (
              <label className="block w-36">
                <span className={campo}>% al año</span>
                <input
                  className="vt-input"
                  type="number"
                  min={0}
                  max={15}
                  step={0.5}
                  value={plusvalia}
                  onChange={(e) => setPlusvalia(Math.min(15, Math.max(0, Number(e.target.value) || 0)))}
                />
              </label>
            )}
          </div>
          {conPlusvalia && (
            <p className="text-[12.5px] leading-snug text-ink">
              4% al año es la estimación conservadora que usa el sitio. Siempre sale con la leyenda de que no es una garantía.
            </p>
          )}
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
          {conPlusvalia && plusvalia > 0 && (
            <p className="mt-3 rounded-xl bg-canvas px-3 py-2 text-[13px] text-ink">
              Valor estimado en 10 años: <span className="font-bold text-navy">{usd0(valorEn(10))}</span> ({plusvalia}% al año, no es garantía)
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={copiar} className="btn-primary btn-sm">
              {copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiado ? "Copiada" : "Copiar para WhatsApp"}
            </button>
            <button type="button" onClick={() => window.print()} className="btn-secondary btn-sm">
              <Printer className="h-4 w-4" /> Imprimir o guardar PDF
            </button>
          </div>
        </div>
      </div>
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
      <div className="flex items-end justify-between border-b-2 border-navy pb-3">
        <Logo />
        <div className="text-right text-[11px] leading-snug text-ink">
          <p className="text-[15px] font-bold text-navy">Cotización</p>
          <p>{fecha}</p>
          {cliente && <p>Para: <span className="font-semibold text-navy">{cliente}</span></p>}
          {asesor.trim() && <p>Asesor: {asesor.trim()}</p>}
        </div>
      </div>

      <div className="relative mt-3 h-[42mm] overflow-hidden rounded-xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/propiedades/los-venados-terreno.webp" alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 bg-navy/85 px-4 py-2 text-white">
          <p className="text-[15px] font-bold leading-tight">Desarrollo Los Venados</p>
          <p className="text-[11px]">Blvd. 2000, por la salida a Tecate, Tijuana, B.C.</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[1.25fr_1fr] gap-4">
        <div className="rounded-xl border-2 border-line px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-dark">Tu lote</p>
          <p className="text-[19px] font-bold leading-tight">Manzana {manzana}, lote {lote.lote}</p>
          <p className="text-[12px] text-ink">{lote.m2} m² · Lote {comercial ? "comercial" : "habitacional"}</p>
          <dl className="mt-3 divide-y divide-line border-y border-line text-[12.5px]">
            {[
              ["Precio por m²", usd(precio)],
              ["Precio total", usd(total)],
              [`Enganche (${enganchePct}%)`, usd(enganche)],
              ["Saldo a mensualidades", usd(saldo)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-1.5">
                <dt className="text-ink">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex flex-col justify-center rounded-xl bg-navy p-4 text-white">
          <p className="text-[12px] text-white/80">{plazo} mensualidades fijas, sin intereses, de</p>
          <p className="text-[30px] font-bold leading-tight tabular-nums">{usd(mensualidad)}</p>
          <p className="mt-2 border-t border-white/25 pt-2 text-[12px] text-white/80">
            Apartas con <span className="font-bold text-white">{usd(enganche)}</span> de enganche
          </p>
        </div>
      </div>

      <div className="mt-3 rounded-xl border-2 border-line px-4 py-3">
        <p className="text-[13px] font-bold">Por qué Los Venados</p>
        <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2">
          {VENTAJAS.map(([t, d]) => (
            <div key={t} className="flex gap-2">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-dark" strokeWidth={3} />
              <p className="text-[12px] leading-snug text-ink">
                <span className="font-semibold text-navy">{t}.</span> {d}
              </p>
            </div>
          ))}
        </div>
      </div>

      {conPlusvalia && plusvalia > 0 && (
        <div className="mt-3 rounded-xl border-2 border-line px-4 py-3">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[13px] font-bold">Plusvalía proyectada</p>
            <p className="text-[11px] text-ink">Estimación con {plusvalia}% al año</p>
          </div>
          <p className="mt-1 text-[11.5px] leading-snug text-ink">
            La plusvalía es lo que sube de valor un terreno con los años. Así se vería el valor de tu lote:
          </p>
          <div className="mt-3 space-y-1.5">
            {proyeccion.map(({ a, v }) => (
              <div key={a} className="grid grid-cols-[22mm_1fr_34mm] items-center gap-3 text-[12px]">
                <span className="text-ink">{a === 0 ? "Hoy" : `En ${a} años`}</span>
                <span className="h-3.5 rounded-full bg-canvas">
                  <span
                    className={`block h-full rounded-full ${a === 0 ? "bg-navy" : "bg-accent"}`}
                    style={{ width: `${(v / proyeccion[2].v) * 100}%` }}
                  />
                </span>
                <span className="text-right font-bold tabular-nums">{usd0(v)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[12px]">
            Diferencia estimada a 10 años: <span className="font-bold text-accent-dark">+{usd0(valorEn(10) - total)}</span>
          </p>
        </div>
      )}

      <div className="mt-3 border-t-2 border-navy pt-3">
        <p className="text-[9.5px] leading-snug text-ink">
          Cotización informativa emitida el {fecha}; no constituye una oferta vinculante ni un contrato. Precios en dólares
          estadounidenses, sujetos a cambio sin previo aviso y a la disponibilidad del lote al momento de apartar. Superficie
          conforme al plano de lotificación.
          {conPlusvalia && plusvalia > 0
            ? ` La plusvalía mostrada es una proyección calculada con ${plusvalia}% anual con fines ilustrativos; no es una garantía ni una promesa de rendimiento, y el valor real puede ser mayor o menor.`
            : ""}{" "}
          Las condiciones definitivas son las que se establezcan en el contrato.
        </p>
        <div className="mt-2 flex flex-wrap justify-between gap-x-6 text-[11px] font-semibold">
          <span>Mizar Credit</span>
          <span>Tel. {CONTACT.phoneDisplay}</span>
          <span>{CONTACT.email}</span>
          <span className="font-normal text-ink">{CONTACT.address}</span>
        </div>
      </div>
    </div>
    </>
  );
}
