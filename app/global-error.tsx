"use client";

import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="es">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a1020",
          color: "#ffffff",
          fontFamily:
            "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: "26rem" }}>
          {/* Marca de Mizar: estrella de 8 rayos */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon.svg"
            width={48}
            height={48}
            alt=""
            style={{ marginBottom: "1.25rem", borderRadius: 12, display: "inline-block" }}
          />

          <h1
            style={{
              margin: 0,
              fontSize: "1.6rem",
              fontWeight: 700,
              letterSpacing: "-0.01em",
            }}
          >
            Algo salió mal
          </h1>
          <p
            style={{
              margin: "0.75rem 0 0",
              fontSize: "1rem",
              lineHeight: 1.6,
              color: "rgba(255,255,255,0.65)",
            }}
          >
            Tuvimos un problema al cargar la página. Vuelve a intentarlo.
          </p>

          <button
            onClick={reset}
            style={{
              marginTop: "1.75rem",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "0.5rem",
              border: "none",
              background: "#0b1d3a",
              color: "#ffffff",
              fontSize: "0.95rem",
              fontWeight: 600,
              padding: "0.75rem 1.5rem",
              cursor: "pointer",
            }}
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
