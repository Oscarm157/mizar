"use client";

import { useRef, useState } from "react";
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

      {open && (
        <span
          contentEditable={false}
          className="absolute left-0 top-full z-[210] mt-2 block w-[min(22rem,80vw)] cursor-default rounded-xl border border-line bg-white p-3 text-left shadow-2xl"
          style={{ fontSize: "0.95rem", lineHeight: 1.4, color: "#16203a", fontWeight: 400 }}
        >
          <textarea
            autoFocus
            rows={multiline ? 3 : 2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full resize-none rounded-lg border border-line bg-surface px-3 py-2 font-sans text-[0.9rem] text-navy outline-none focus:border-brand/50 focus:bg-white"
          />
          <span className="mt-2 flex items-center justify-end gap-2">
            <button
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-1.5 text-[0.82rem] font-semibold text-ink hover:bg-surface"
            >
              Cancelar
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-1.5 text-[0.82rem] font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Guardar
            </button>
          </span>
        </span>
      )}
    </span>
  );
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
      fd.set("file", file);
      const { url } = await uploadContentImage(fd);
      await saveContent(id, url, "image");
      router.refresh();
    } catch {
      alert("No se pudo subir la imagen (revisa que sea una imagen menor a 5MB).");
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
        className="inline-flex items-center gap-2 rounded-full bg-navy/90 px-4 py-2 text-[0.82rem] font-semibold text-white shadow-lg backdrop-blur transition-colors hover:bg-brand disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
        {busy ? "Subiendo..." : "Cambiar imagen"}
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
