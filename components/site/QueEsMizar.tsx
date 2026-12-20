import Link from "next/link";
import { ArrowRight } from "lucide-react";

// "¿Qué es Mizar Credit?" de un vistazo: una sola empresa inmobiliaria con tres líneas.

const dibujo = "h-14 w-14 shrink-0 sm:h-[4.5rem] sm:w-[4.5rem]";

/** Lotificación: una manzana con un lote resaltado. */
function Lotes() {
  return (
    <svg viewBox="0 0 80 80" className={dibujo} fill="none" aria-hidden>
      <path d="M8 56 30 20h42L50 56Z" className="fill-brand-light stroke-navy" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M19 38h42M22.7 56l22-36M36.7 56l22-36" className="stroke-navy" strokeWidth="2" />
      <path d="M33.7 38l-11 18h14l11-18Z" className="fill-accent stroke-navy" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M12 68h56" className="stroke-navy/30" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Casa terminada. */
function Casa() {
  return (
    <svg viewBox="0 0 80 80" className={dibujo} fill="none" aria-hidden>
      <path d="M12 38 40 14l28 24" className="stroke-navy" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M19 34v30h42V34" className="fill-brand-light stroke-navy" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M34 64V46h12v18" className="fill-accent stroke-navy" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M24 42h6v6h-6zM50 42h6v6h-6z" className="fill-white stroke-navy" strokeWidth="2" />
      <path d="M8 68h64" className="stroke-navy/30" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Etiqueta de precio con descuento. */
function Descuento() {
  return (
    <svg viewBox="0 0 80 80" className={dibujo} fill="none" aria-hidden>
      <path d="M14 14h26l28 28-26 26-28-28Z" className="fill-brand-light stroke-navy" strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="27" cy="27" r="4" className="fill-white stroke-navy" strokeWidth="2.5" />
      <path d="M34 50 50 34" className="stroke-accent" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="36" cy="38" r="3.2" className="fill-accent" />
      <circle cx="48" cy="46" r="3.2" className="fill-accent" />
    </svg>
  );
}

const LINEAS = [
  {
    Dibujo: Lotes,
    nombre: "Terrenos a mensualidades",
    queEs: "Aparta con 10% y paga a meses, sin banco ni intereses.",
    href: "/desarrollos",
  },
  {
    Dibujo: Casa,
    nombre: "Casas con entrega inmediata",
    queEs: "Listas para vivir o rentar, por debajo del precio de mercado.",
    href: "/entregas-inmediatas",
  },
  {
    Dibujo: Descuento,
    nombre: "Cesiones de derechos",
    queEs: "Vienen de remates hipotecarios, por eso cuestan menos. De contado y ante notario.",
    href: "/cesiones",
  },
];

/** Las tres líneas como diagrama: un tronco (la empresa) y tres ramas. Va en la primera lámina del inicio. */
export default function LineasMizar() {
  return (
    <div className="rounded-3xl bg-white p-5 text-navy shadow-[0_30px_60px_-30px_rgba(0,0,0,0.5)] sm:p-7">
      <p className="mb-3 font-display text-[1.15rem] font-bold leading-tight sm:mb-4 sm:text-[1.4rem]">¿Cómo quieres comprar?</p>
      <ol>
      {LINEAS.map((l, i) => (
        <li key={l.nombre} className="border-t-2 border-line py-3 last:pb-0 sm:py-4">
          <Link href={l.href} className="group flex items-center gap-4 sm:gap-5">
            <l.Dibujo />
            <span className="min-w-0 flex-1">
              <span className="block text-[1.05rem] font-bold leading-snug text-navy sm:text-[1.15rem]">
                <span className="mr-1.5 text-accent">{i + 1}.</span>
                {l.nombre}
              </span>
              <span className="mt-1 hidden text-[0.95rem] leading-snug text-ink sm:block">{l.queEs}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-accent transition-transform group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
      </ol>
    </div>
  );
}
