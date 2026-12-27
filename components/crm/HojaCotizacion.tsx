import { Check } from "lucide-react";
import Logo from "@/components/Logo";
import { CONTACT } from "@/lib/contact";
import { PDF_ORIGINAL, type PdfConfig } from "@/lib/cotizacion-pdf";

export type DatosCotizacion = {
  fecha: string;
  cliente: string;
  asesor: string;
  manzana: number;
  lote: number;
  m2: number;
  comercial: boolean;
  precio: number;
  total: number;
  enganchePct: number;
  enganche: number;
  saldo: number;
  plazo: number;
  mensualidad: number;
};

export const usd = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD`;
export const usd0 = (n: number) => `$${Math.round(n).toLocaleString("en-US")} USD`;
export const valorFuturo = (total: number, pct: number, anios: number) => total * Math.pow(1 + pct / 100, anios);

// Solo se recorta un lado: el alto en fotos verticales y el ancho en las panorámicas.
const POSICION = { arriba: "0% 0%", centro: "50% 50%", abajo: "100% 100%" };
/** Proporción del recuadro de la foto (ancho entre alto). */
export const RECUADRO_FOTO = 1.24;

/** Contenido de la hoja PDF. La usan la vista previa y la impresión, para que siempre coincidan. */
export function HojaCotizacion({ d, cfg }: { d: DatosCotizacion; cfg: PdfConfig }) {
  const { foto, ventajas, plusvalia } = cfg;
  const puntos = ventajas.puntos.filter((p) => p.titulo.trim() || p.texto.trim());
  const conPlusvalia = plusvalia.activa && plusvalia.pct > 0;
  const proyeccion = [0, 5, 10].map((a) => ({ a, v: valorFuturo(d.total, plusvalia.pct, a) }));
  const titulo = foto.titulo.trim() || PDF_ORIGINAL.foto.titulo;

  return (
    <>
      <div className="flex items-end justify-between border-b-2 border-navy pb-3">
        <Logo />
        <div className="text-right text-[11px] leading-snug text-ink">
          <p className="text-[15px] font-bold text-navy">Cotización</p>
          <p>{d.fecha}</p>
          {d.cliente && <p>Para: <span className="font-semibold text-navy">{d.cliente}</span></p>}
          {d.asesor.trim() && <p>Asesor: {d.asesor.trim()}</p>}
        </div>
      </div>

      <div className="mt-3">
        <p className="break-words text-[19px] font-bold leading-tight">{titulo}</p>
        {foto.lugar.trim() && <p className="mt-0.5 break-words text-[12px] text-ink">{foto.lugar}</p>}
      </div>

      {/* La foto va en un recuadro casi de su proporción, sin nada encima, para que se aprecie completa. */}
      <div className={`mt-3 grid gap-4 ${foto.activa ? "h-[76mm] grid-cols-2" : ""}`}>
        {foto.activa && (
          <div className="min-h-0 overflow-hidden rounded-xl border-2 border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto.url} alt="" className="h-full w-full object-cover" style={{ objectPosition: POSICION[foto.encuadre] }} />
          </div>
        )}
        <div className="flex flex-col rounded-xl border-2 border-line px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-accent-dark">Tu lote</p>
          <p className="text-[19px] font-bold leading-tight">Manzana {d.manzana}, lote {d.lote}</p>
          <p className="text-[12px] text-ink">{d.m2} m² · Lote {d.comercial ? "comercial" : "habitacional"}</p>
          <dl className="mt-3 flex flex-1 flex-col divide-y divide-line border-t border-line text-[12.5px]">
            {[
              ["Precio por m²", usd(d.precio)],
              ["Precio total", usd(d.total)],
              [`Enganche (${d.enganchePct}%)`, usd(d.enganche)],
              ["Saldo a mensualidades", usd(d.saldo)],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-1 items-center justify-between gap-4 py-2">
                <dt className="text-ink">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-6 rounded-xl bg-navy px-5 py-3 text-white">
        <div>
          <p className="text-[12px] text-white/80">{d.plazo} mensualidades fijas, sin intereses, de</p>
          <p className="text-[28px] font-bold leading-tight tabular-nums">{usd(d.mensualidad)}</p>
        </div>
        <div className="border-l border-white/30 pl-6">
          <p className="text-[12px] text-white/80">Apartas con un enganche de</p>
          <p className="text-[19px] font-bold leading-tight tabular-nums">{usd(d.enganche)}</p>
        </div>
      </div>

      {ventajas.activa && puntos.length > 0 && (
        <div className="mt-3 rounded-xl border-2 border-line px-4 py-3">
          <p className="break-words text-[13px] font-bold">{ventajas.titulo.trim() || PDF_ORIGINAL.ventajas.titulo}</p>
          <div className="mt-2 grid grid-cols-2 gap-x-6 gap-y-2">
            {puntos.map((p, i) => (
              <div key={i} className="flex gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-dark" strokeWidth={3} />
                <p className="min-w-0 break-words text-[12px] leading-snug text-ink">
                  {p.titulo.trim() && <span className="font-semibold text-navy">{p.titulo.trim().replace(/\.$/, "")}. </span>}
                  {p.texto}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {conPlusvalia && (
        <div className="mt-3 rounded-xl border-2 border-line px-4 py-3">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[13px] font-bold">Plusvalía proyectada</p>
            <p className="text-[11px] text-ink">Estimación con {plusvalia.pct}% al año</p>
          </div>
          {plusvalia.texto.trim() && <p className="mt-1 break-words text-[11.5px] leading-snug text-ink">{plusvalia.texto}</p>}
          <div className="mt-3 space-y-1.5">
            {proyeccion.map(({ a, v }) => (
              <div key={a} className="grid grid-cols-[22mm_1fr_34mm] items-center gap-3 text-[12px]">
                <span className="text-ink">{a === 0 ? "Hoy" : `En ${a} años`}</span>
                <span className="h-3.5 rounded-full bg-canvas">
                  <span className={`block h-full rounded-full ${a === 0 ? "bg-navy" : "bg-accent"}`} style={{ width: `${(v / proyeccion[2].v) * 100}%` }} />
                </span>
                <span className="text-right font-bold tabular-nums">{usd0(v)}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[12px]">
            Diferencia estimada a 10 años: <span className="font-bold text-accent-dark">+{usd0(proyeccion[2].v - d.total)}</span>
          </p>
        </div>
      )}

      <div className="mt-3 border-t-2 border-navy pt-3">
        <p className="text-[9.5px] leading-snug text-ink">
          Cotización informativa emitida el {d.fecha}; no constituye una oferta vinculante ni un contrato. Precios en dólares
          estadounidenses, sujetos a cambio sin previo aviso y a la disponibilidad del lote al momento de apartar. Superficie
          conforme al plano de lotificación.
          {conPlusvalia
            ? ` La plusvalía mostrada es una proyección calculada con ${plusvalia.pct}% anual con fines ilustrativos; no es una garantía ni una promesa de rendimiento, y el valor real puede ser mayor o menor.`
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
    </>
  );
}
