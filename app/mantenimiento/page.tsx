import type { Metadata } from "next";
import Logo from "@/components/Logo";

export const metadata: Metadata = {
  title: "Sitio en preparación",
  description: "El sitio de Mizar está en ajustes finales.",
  robots: { index: false, follow: false },
};

export default function MantenimientoPage() {
  return (
    <main className="fixed inset-0 z-[2147483647] flex min-h-screen flex-col overflow-hidden bg-ink-900 text-white">
      {/* Glow de marca + retícula tipo plano, para leer intencional y no genérico */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 50% -10%, rgba(36,86,230,0.28), transparent 60%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage:
            "radial-gradient(120% 90% at 50% 20%, black, transparent 75%)",
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <Logo dark />

        <p className="mt-12 text-[0.7rem] font-semibold uppercase tracking-[0.34em] text-brand-light/70">
          Sitio en preparación
        </p>

        <h1
          className="mt-5 max-w-2xl text-4xl font-bold leading-[1.08] sm:text-5xl"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Estamos afinando
          <br className="hidden sm:block" /> los últimos detalles
        </h1>

        <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-white/65">
          El sitio está en ajustes finales: puliendo el diseño y dejando todo
          listo. Vuelve en unos días.
        </p>

        {/* Barra indeterminada: señal de trabajo en curso */}
        <div className="mt-10 h-[3px] w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-1/2 rounded-full bg-brand" style={{ animation: "mizar-progress 1.8s ease-in-out infinite" }} />
        </div>
      </div>

      <footer className="relative z-10 pb-8 text-center text-[0.72rem] text-white/35">
        Mizar Credit
      </footer>
    </main>
  );
}
