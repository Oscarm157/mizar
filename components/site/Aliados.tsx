"use client";

import { ArrowRight } from "lucide-react";
import { openLead } from "@/lib/ui-events";

// Reunión del 10 dic 2026: Mizar también quiere ser plataforma para quien tiene
// un terreno y no sabe cómo moverlo (venta o aportación) y para brokers que
// comparten comisión. Dos columnas sobrias, sin íconos de relleno.
const BLOQUES = [
  {
    title: "¿Tienes un terreno?",
    text: "Lo revisamos contigo y, si encaja, lo comercializamos: venta directa o aportación a un desarrollo.",
    cta: "Quiero vender mi terreno",
    ctx: {
      title: "Cuéntanos de tu terreno",
      interes: "Vender mi propiedad",
      perfil: "Dueño de terreno",
      mensaje: "Tengo un terreno y quiero venderlo o aportarlo a un desarrollo.",
    },
  },
  {
    title: "¿Eres broker?",
    text: "Comparte nuestro inventario con tus clientes y gana comisión por cada operación cerrada. Te damos fichas, planos y corridas.",
    cta: "Quiero ser broker aliado",
    ctx: {
      title: "Trabajemos juntos",
      interes: "Otro",
      perfil: "Broker",
      mensaje: "Soy broker y quiero comercializar el inventario de Mizar.",
    },
  },
];

export default function Aliados() {
  return (
    <div className="grid gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line md:grid-cols-2">
      {BLOQUES.map((b) => (
        <div key={b.title} className="flex flex-col bg-white p-6 sm:p-8">
          <p className="font-display text-[1.35rem] font-bold leading-tight text-navy sm:text-[1.5rem]">{b.title}</p>
          <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink">{b.text}</p>
          <button
            type="button"
            onClick={() => openLead(b.ctx)}
            className="group mt-5 inline-flex items-center gap-1.5 self-start text-[0.95rem] font-semibold text-accent"
          >
            {b.cta}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
