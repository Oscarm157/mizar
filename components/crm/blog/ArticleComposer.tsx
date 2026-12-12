"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useSearchParams } from "next/navigation";
import { draftArticleAction } from "@/app/admin/blog-actions";
import { CategoryCombobox } from "./CategoryCombobox";
import { CoverImageInput } from "./CoverImageInput";

type InputMode = "url" | "text";

const TABS: { id: InputMode; label: string }[] = [
  { id: "url", label: "URL" },
  { id: "text", label: "Texto" },
];

const label = "mb-1.5 block text-[12.5px] font-medium text-ink/70";

interface Props {
  categories: string[];
}

export function ArticleComposer({ categories }: Props) {
  const [mode, setMode] = useState<InputMode>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const params = useSearchParams();
  const serverError = params.get("error");

  const canGenerate = useMemo(() => {
    if (mode === "url") return url.trim().length > 5;
    return text.trim().length > 30;
  }, [mode, url, text]);

  const extract = async (): Promise<string> => {
    if (mode === "url") {
      const res = await fetch("/api/blog/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo leer la URL.");
      return data.text as string;
    }
    return text;
  };

  const handler = async (fd: FormData) => {
    setError(null);
    setLoading(true);
    let source: string;
    try {
      source = await extract();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo procesar la fuente.");
      setLoading(false);
      return;
    }
    fd.set("source", source);
    try {
      await draftArticleAction(fd);
    } finally {
      // Si la acción falla redirige a esta misma ruta y el componente no se
      // remonta: sin esto el botón se queda girando "Generando borrador" para
      // siempre y no se puede reintentar.
      setLoading(false);
    }
  };

  return (
    <form action={handler}>
      <AnimatePresence>
        {(error || serverError) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="mb-5 flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
          >
            <span aria-hidden className="mt-[7px] inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" />
            <p className="text-[13px] leading-relaxed text-ink">
              {error ??
                (serverError === "empty"
                  ? "La fuente no devolvió texto legible. Revisa la URL o pega el texto directo."
                  : "La redacción con IA no respondió. Suele ser que la fuente es muy larga o que el servicio tardó de más. Vuelve a intentar; si sigue igual, avísame para revisar el registro de errores.")}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Paso 1: Fuente */}
        <section className="panel-card flex flex-col p-5">
          <div className="mb-4 flex items-baseline gap-2.5">
            <span className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink/60">Paso 1</span>
            <h2 className="text-[18px] font-semibold text-navy">Fuente</h2>
          </div>

          <div className="mb-5 flex gap-1 rounded-xl border border-line bg-surface p-1">
            {TABS.map((t) => {
              const active = mode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setMode(t.id)}
                  className="relative flex-1 rounded-[9px] px-4 py-2 text-[13px] font-medium transition-colors"
                >
                  {active && (
                    <motion.span
                      layoutId="composer-tab"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-[9px] border border-[#c8d4e6] bg-white"
                    />
                  )}
                  <span
                    className="relative z-10"
                    style={{ color: active ? "var(--color-navy)" : "var(--color-ink)" }}
                  >
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {mode === "url" && (
              <motion.div
                key="url"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="flex-1"
              >
                <label className="mb-2 block text-[13px] font-medium text-ink">URL fuente</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://…"
                  className="vt-input"
                />
                <p className="mt-3 text-[13px] leading-relaxed text-ink/60">
                  Portales de noticias, comunicados y blogs. No funciona con contenido renderizado por JavaScript.
                </p>
              </motion.div>
            )}

            {mode === "text" && (
              <motion.div
                key="text"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="flex flex-1 flex-col"
              >
                <label className="mb-2 flex items-center justify-between text-[13px] font-medium text-ink">
                  <span>Texto fuente</span>
                  <span className="tabular-nums text-[12px] text-ink/60">{text.length.toLocaleString()} caracteres</span>
                </label>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Pega aquí la nota, comunicado o boletín…"
                  rows={10}
                  className="vt-textarea min-h-[220px] flex-1"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Paso 2: Dirección editorial */}
        <section className="panel-card flex flex-col p-5">
          <div className="mb-4 flex items-baseline gap-2.5">
            <span className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink/60">Paso 2</span>
            <h2 className="text-[18px] font-semibold text-navy">Dirección editorial</h2>
          </div>

          <div className="flex flex-col gap-5">
            <div>
              <span className={label}>Categoría</span>
              <CategoryCombobox categories={categories} />
            </div>

            <div>
              <label htmlFor="guidance" className={label}>Ángulo de la nota</label>
              <textarea
                id="guidance"
                name="guidance"
                rows={4}
                className="vt-textarea resize-y"
                placeholder="¿A quién va dirigida? ¿Qué enfatizar? Opcional."
              />
              <p className="mt-1.5 text-[12px] leading-relaxed text-ink/60">
                Si lo dejas vacío, la IA redacta con el criterio editorial estándar de Mizar.
              </p>
            </div>

            <div>
              <span className={label}>Portada</span>
              <CoverImageInput />
            </div>
          </div>

          <div className="mt-6 pt-1">
            <button
              type="submit"
              disabled={!canGenerate || loading}
              className="btn-primary h-11 w-full disabled:opacity-60"
            >
              {loading ? (
                <>
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" className="animate-spin">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.2" strokeOpacity="0.3" />
                    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                  <span>Generando borrador…</span>
                </>
              ) : (
                <span>Generar borrador</span>
              )}
            </button>
            <p className="mt-2.5 text-center text-[12px] text-ink/60">
              {canGenerate || loading
                ? "Extrae la fuente, redacta con las reglas de voz de Mizar y abre el editor."
                : mode === "url"
                  ? "Falta la URL de la fuente para poder generar el borrador."
                  : "Pega al menos un párrafo de la fuente para poder generar el borrador."}
            </p>
          </div>
        </section>
      </div>
    </form>
  );
}
