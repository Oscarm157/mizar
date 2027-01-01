"use client";

import { ArrowRight, Check } from "lucide-react";
import { openLead } from "@/lib/ui-events";
import { EditableText } from "@/components/editable/Editable";

// Reunión del 10 dic 2026: Mizar también quiere ser plataforma para quien tiene
// un terreno y no sabe cómo moverlo (venta o aportación) y para brokers que
// comparten comisión. Dos tarjetas con lo concreto de cada esquema y un botón claro.
const BLOQUES = [
  {
    tag: "Propietarios",
    puntos: [
      "Revisamos ubicación, superficie y situación legal",
      "Venta directa o aportación a un desarrollo",
      "Un asesor te presenta la propuesta",
    ],
    cta: "Quiero vender mi terreno",
    ctx: {
      title: "Información de tu terreno",
      interes: "Vender mi propiedad",
      perfil: "Dueño de terreno",
      mensaje: "Tengo un terreno y quiero venderlo o aportarlo a un desarrollo.",
    },
  },
  {
    tag: "Brokers e inmobiliarias",
    puntos: [
      "Comisión compartida por operación cerrada",
      "Fichas, planos y planes de pago para tus clientes",
      "Propiedades en varios estados del país",
    ],
    cta: "Quiero ser broker aliado",
    ctx: {
      title: "Trabajemos juntos",
      interes: "Otro",
      perfil: "Broker",
      mensaje: "Soy broker y quiero comercializar el inventario de Mizar.",
    },
  },
];

export default function Aliados({ c }: { c: Record<string, string> }) {
  const t = (id: string) => <EditableText id={id} value={c[id]} multiline={id.endsWith("text") || id.endsWith("sub")} />;
  return (
    <div>
      <div className="mb-6 sm:mb-8">
        <h2 className="font-display text-[1.75rem] font-bold leading-tight tracking-tight text-navy sm:text-[2.25rem]">{t("home.aliados.title")}</h2>
        <p className="mt-2 hidden max-w-2xl text-[1.02rem] leading-relaxed text-ink sm:block">
          {t("home.aliados.sub")}
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
        {BLOQUES.map((b, i) => {
          const dark = i === 0;
          return (
            <div
              key={b.tag}
              className={`flex flex-col rounded-2xl border-2 p-5 sm:p-8 ${dark ? "border-navy bg-navy text-white" : "border-line bg-white"}`}
            >
              <p className={`text-[0.78rem] font-bold uppercase tracking-[0.08em] ${dark ? "text-accent" : "text-accent-dark"}`}>{b.tag}</p>
              <p className={`mt-1.5 font-display text-[1.45rem] font-bold leading-tight sm:text-[1.65rem] ${dark ? "text-white" : "text-navy"}`}>{t(`home.aliados.${i + 1}.title`)}</p>
              <p className={`mt-2 text-[0.98rem] leading-relaxed ${dark ? "text-white/85" : "text-ink"}`}>{t(`home.aliados.${i + 1}.text`)}</p>
              <ul className={`mt-4 hidden space-y-2 border-t pt-4 sm:block text-[0.95rem] ${dark ? "border-white/15 text-white/90" : "border-line text-navy"}`}>
                {b.puntos.map((t) => (
                  <li key={t} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={3} /> {t}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => openLead(b.ctx)}
                className={`group mt-5 inline-flex cursor-pointer items-center justify-center gap-1.5 self-start rounded-full px-5 py-3 text-[0.95rem] font-semibold transition-colors max-sm:w-full ${
                  dark ? "bg-accent text-white hover:bg-accent-dark" : "bg-navy text-white hover:bg-navy/90"
                }`}
              >
                {b.cta}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
