"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, Pencil } from "lucide-react";
import { MarkdownPreview } from "./MarkdownPreview";
import { CategoryCombobox } from "./CategoryCombobox";
import { CoverImageInput } from "./CoverImageInput";
import type { ArticleRow } from "@/lib/blog/data";

const labelCls = "mb-1.5 block text-[12.5px] font-medium text-ink/70";
const metaLabel = "mb-1 block text-[11.5px] font-medium text-ink/60";

/** El textarea siempre está montado (hidden por CSS en vista previa) para que
 *  su value viaje en el submit nativo sin estados de React intermedios. */
function MarkdownField({
  name,
  label,
  defaultValue,
  rows,
}: {
  name: string;
  label: string;
  defaultValue: string;
  rows: number;
}) {
  const [value, setValue] = useState(defaultValue);
  const [mode, setMode] = useState<"write" | "preview">("write");

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <label className="text-[12.5px] font-medium text-ink/70" htmlFor={name}>
          {label}
        </label>
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5">
          <button
            type="button"
            onClick={() => setMode("write")}
            aria-pressed={mode === "write"}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium transition-colors ${
              mode === "write" ? "bg-white text-navy shadow-sm" : "text-ink/60 hover:text-ink"
            }`}
          >
            <Pencil className="size-3" strokeWidth={2} /> Escribir
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            aria-pressed={mode === "preview"}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium transition-colors ${
              mode === "preview" ? "bg-white text-navy shadow-sm" : "text-ink/60 hover:text-ink"
            }`}
          >
            <Eye className="size-3" strokeWidth={2} /> Vista
          </button>
        </div>
      </div>

      <textarea
        id={name}
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={rows}
        className={`vt-textarea font-mono text-[13px] leading-relaxed ${mode === "preview" ? "hidden" : ""}`}
      />

      {mode === "preview" && (
        <div
          className="overflow-y-auto rounded-xl border border-line bg-white px-4 py-3.5"
          style={{ minHeight: `${rows * 1.6}rem` }}
        >
          <MarkdownPreview>{value}</MarkdownPreview>
        </div>
      )}
    </div>
  );
}

function SaveBar() {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-canvas/90 px-4 py-3.5 backdrop-blur sm:-mx-7 sm:px-7">
      <button
        type="submit"
        disabled={pending}
        className="btn-primary btn-sm disabled:opacity-70"
      >
        {pending ? "Guardando…" : "Guardar cambios"}
      </button>
      <span className="text-[12px] text-ink/60">
        Los cambios no se publican hasta que uses Publicar.
      </span>
    </div>
  );
}

export function ArticleEditor({
  action,
  article,
  categories,
}: {
  action: (formData: FormData) => Promise<void>;
  article: ArticleRow;
  categories: string[];
}) {
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Workspace de contenido */}
        <section className="panel-card p-6">
          <p className="mb-4 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink/60">
            Contenido
          </p>
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls} htmlFor="title">Título</label>
              <input
                id="title"
                name="title"
                defaultValue={article.title}
                required
                className="vt-input"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="excerpt">Extracto</label>
              <input
                id="excerpt"
                name="excerpt"
                defaultValue={article.excerpt ?? ""}
                className="vt-input"
              />
            </div>
            <MarkdownField
              name="body"
              label="Cuerpo (Markdown)"
              defaultValue={article.body ?? ""}
              rows={18}
            />
          </div>
        </section>

        {/* Inspector de metadatos */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <section className="panel-card p-5">
            <p className="mb-4 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink/60">
              Metadatos
            </p>
            <div className="flex flex-col gap-4">
              <div>
                <label className={metaLabel} htmlFor="slug">Slug</label>
                <input
                  id="slug"
                  name="slug"
                  defaultValue={article.slug}
                  className="vt-input font-mono text-[12.5px]"
                />
              </div>
              <div>
                <label className={metaLabel}>Categoría</label>
                <CategoryCombobox
                  name="category"
                  defaultValue={article.category ?? ""}
                  categories={categories}
                />
              </div>
              <div>
                <label className={metaLabel} htmlFor="author">Autor</label>
                <input
                  id="author"
                  name="author"
                  defaultValue={article.author ?? ""}
                  placeholder="Equipo Mizar"
                  className="vt-input"
                />
              </div>
              <div>
                <label className={metaLabel} htmlFor="readMin">Tiempo de lectura (min)</label>
                <input
                  id="readMin"
                  name="readMin"
                  type="number"
                  min="1"
                  defaultValue={article.readMin ?? ""}
                  placeholder="5"
                  className="vt-input"
                />
              </div>
              <div>
                <label className={metaLabel}>Portada</label>
                <CoverImageInput
                  defaultUrl={article.coverUrl ?? ""}
                  defaultPathname={article.coverPathname ?? ""}
                />
              </div>
              <label className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5 text-[12.5px] leading-snug text-ink cursor-pointer">
                <input
                  type="checkbox"
                  name="featured"
                  defaultChecked={article.featured}
                  className="mt-0.5 size-4 shrink-0 accent-brand"
                />
                Destacar en portada del blog
              </label>
            </div>
          </section>
        </aside>
      </div>

      <SaveBar />
    </form>
  );
}
