"use client";

import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Pencil, ImagePlus, Loader2 } from "lucide-react";
import { saveContent, uploadContentImage } from "@/lib/content-actions";
import { useEdit } from "./EditLayer";

// Texto editable in situ. Fuera de modo edición renderiza el string tal cual
// (idéntico al original); en modo edición agrega outline + lápiz y un popover.
export function EditableText({
  id,
  value,
  multiline = false,
}: {
  id: string;
  value: string;
  multiline?: boolean;
}) {
  const { editMode } = useEdit();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  if (!editMode) return <>{value}</>;

  async function save() {
    setSaving(true);
    try {
      await saveContent(id, draft);
      setOpen(false);
      router.refresh();
    } catch {
      alert("No se pudo guardar el cambio. Intenta de nuevo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <span className="relative inline">
      <span
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDraft(value);
          setOpen(true);
        }}
        className="cursor-pointer rounded outline-dashed outline-1 outline-offset-2 outline-brand/60 transition-colors hover:bg-brand/10"
      >
        {value}
        <Pencil className="ml-1 inline h-[0.7em] w-[0.7em] -translate-y-[0.1em] text-brand" />
      </span>

      {open &&
        createPortal(
          // Ventana aparte: dentro del carrusel o de un enlace el cuadro se cortaba o navegaba.
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cambiar texto"
            className="fixed inset-0 z-[210] grid place-items-center bg-navy/40 p-4"
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) setOpen(false);
            }}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") setOpen(false);
            }}
          >
            <div className="w-full max-w-md rounded-2xl border-2 border-line bg-white p-5 text-left shadow-2xl">
              <p className="mb-3 text-[1.05rem] font-bold text-navy">Cambiar texto</p>
              <textarea
                autoFocus
                aria-label="Texto"
                rows={multiline ? 5 : 3}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full resize-none rounded-lg border-2 border-line bg-white px-3 py-2 text-[1rem] leading-relaxed text-navy outline-none focus:border-navy"
              />
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="cursor-pointer rounded-lg border-2 border-line px-4 py-2 text-[0.9rem] font-semibold text-navy hover:bg-surface"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving || !draft.trim()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-[0.9rem] font-semibold text-white hover:bg-brand-dark disabled:cursor-default disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Guardar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}

// Las fotos de un celular pesan más de lo que acepta el servidor (4.5 MB): se
// reducen a 2000 px en el navegador antes de subirlas.
async function reducir(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/jpeg", 0.86));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

// Control para reemplazar una imagen. Solo se muestra en modo edición; fuera de
// él renderiza null (no afecta al público). Se coloca sobre la imagen a cambiar.
export function EditableImage({
  id,
  className = "",
}: {
  id: string;
  className?: string;
}) {
  const { editMode } = useEdit();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  if (!editMode) return null;

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.set("file", await reducir(file));
      const { url } = await uploadContentImage(fd);
      await saveContent(id, url, "image");
      router.refresh();
    } catch {
      alert("No se pudo subir la foto. Usa una imagen JPG o PNG e intenta de nuevo.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={`absolute z-[200] ${className}`}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border-2 border-white bg-navy px-4 py-2.5 text-[0.9rem] font-semibold text-white shadow-lg backdrop-blur transition-colors hover:bg-brand disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {busy ? "Subiendo..." : "Cambiar foto"}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={onPick}
        className="hidden"
      />
    </div>
  );
}
