"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, Image as ImageIcon, Download, Trash2, X, Eye } from "lucide-react";
import { deleteLeadFile } from "@/app/admin/(panel)/leads/actions";

const MAX_FILE_BYTES = 4.4 * 1024 * 1024;

type LeadFile = {
  id: string;
  name: string;
  url: string;
  contentType: string | null;
  size: number | null;
};

// Los adjuntos son blobs privados; se sirven por una ruta protegida, no por la URL del blob.
const fileHref = (leadId: string, fileId: string) =>
  `/admin/leads/${leadId}/files/${fileId}`;

const isImage = (t: string | null) => !!t && t.startsWith("image/");
const isPdf = (t: string | null) => t === "application/pdf";
const canPreview = (t: string | null) => isImage(t) || isPdf(t);

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Files({
  leadId,
  files,
  editable = true,
}: {
  leadId: string;
  files: LeadFile[];
  editable?: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<LeadFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (file.size > MAX_FILE_BYTES) {
      setError("El archivo supera 4.5MB.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("leadId", leadId);
      const res = await fetch("/api/admin/lead-upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error("upload-failed");
      router.refresh();
    } catch {
      setError("No se pudo subir. Revisa el archivo (máx. 4.5MB) e inténtalo de nuevo.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      {editable && (
        <>
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface p-2.5">
            <input
              ref={inputRef}
              type="file"
              onChange={onPick}
              disabled={busy}
              className="block w-full text-[13px] text-ink file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-[12.5px] file:font-medium file:text-navy hover:file:bg-brand-light disabled:opacity-60"
            />
            {busy && (
              <span className="inline-flex shrink-0 items-center gap-1.5 px-1 text-[13px] font-semibold text-ink">
                <Upload className="size-3.5 animate-pulse" strokeWidth={1.9} />
                Subiendo…
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[13px] text-ink/70">Cualquier tipo de archivo, hasta 4.5MB.</p>
          {error && <p className="mt-1.5 text-[13px] text-[#be123c]">{error}</p>}
        </>
      )}

      {files.length === 0 && !editable && (
        <p className="text-[13.5px] text-ink">Aún no hay archivos.</p>
      )}

      {files.length > 0 && (
        <ul
          className={`${editable ? "mt-4" : ""} divide-y divide-line overflow-hidden rounded-xl border border-line`}
        >
          {files.map((f) => (
            <li
              key={f.id}
              className="flex items-center gap-3 bg-white px-3.5 py-2.5 transition-colors hover:bg-surface"
            >
              <span className="text-ink">
                {isImage(f.contentType) ? (
                  <ImageIcon className="size-4" strokeWidth={1.6} />
                ) : (
                  <FileText className="size-4" strokeWidth={1.6} />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[14px] font-medium text-navy">{f.name}</p>
                {f.size != null && (
                  <p className="text-[12.5px] tabular-nums text-ink">{fmtSize(f.size)}</p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {canPreview(f.contentType) && (
                  <button
                    type="button"
                    onClick={() => setPreview(f)}
                    title="Vista previa"
                    className="rounded-md p-1.5 text-ink transition-colors hover:bg-surface hover:text-navy"
                  >
                    <Eye className="size-4" strokeWidth={1.7} />
                  </button>
                )}
                <a
                  href={fileHref(leadId, f.id)}
                  download={f.name}
                  title="Descargar"
                  className="rounded-md p-1.5 text-ink transition-colors hover:bg-surface hover:text-navy"
                >
                  <Download className="size-4" strokeWidth={1.7} />
                </a>
                {editable && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm(`¿Eliminar ${f.name}?`))
                        startTransition(() => deleteLeadFile(f.id, leadId));
                    }}
                    title="Eliminar"
                    className="rounded-md p-1.5 text-ink transition-colors hover:bg-brand-light hover:text-[#be123c]"
                  >
                    <Trash2 className="size-4" strokeWidth={1.7} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/55 p-4 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="truncate text-[13px] font-medium text-navy">{preview.name}</span>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-md p-1 text-ink hover:text-navy"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto bg-surface">
              {isImage(preview.contentType) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={fileHref(leadId, preview.id)} alt={preview.name} className="mx-auto block max-h-[80vh] w-auto" />
              ) : (
                <iframe src={fileHref(leadId, preview.id)} title={preview.name} className="h-[80vh] w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
