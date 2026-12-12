"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, MoveLeft, AlertTriangle } from "lucide-react";
import Reveal from "@/components/Reveal";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-6 py-20">
      <Reveal immediate variant="up" className="w-full max-w-md text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-light text-brand">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight text-navy sm:text-3xl">
          Algo salió mal
        </h1>
        <p className="mt-3 text-[1rem] leading-relaxed text-ink">
          No pudimos cargar esta sección. Vuelve a intentarlo en un momento; si
          el problema sigue, escríbenos y lo revisamos.
        </p>
        {error.digest ? (
          <p className="mt-3 text-[0.78rem] text-ink/60">
            Referencia: {error.digest}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button onClick={reset} className="btn-primary">
            <RotateCw className="h-4 w-4" /> Reintentar
          </button>
          <Link href="/" className="btn-secondary">
            <MoveLeft className="h-4 w-4" /> Volver al inicio
          </Link>
        </div>
      </Reveal>
    </main>
  );
}
