"use client";

import { reducirFoto } from "@/lib/reducir-foto";
import { useEffect, useRef, useState, useLayoutEffect } from "react";
import Image from "next/image";
import { UploadCloud, Star, X, GripVertical, Loader2, Maximize2 } from "lucide-react";
import VisorFotos from "./VisorFotos";
import type { DraftPhoto } from "./propertyDraft";

type Props = {
  photos: DraftPhoto[];
  onChange: (photos: DraftPhoto[]) => void;
};

// crypto.randomUUID solo existe en contextos seguros (HTTPS/localhost). El id de
// foto es interno (key de UI), así que con fallback funciona también por HTTP.
function genId() {
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function PhotoUploader({ photos, onChange }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState<Set<string>>(new Set());
  const [viendo, setViendo] = useState<string | null>(null);
  const dragIndex = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Siempre apuntamos al último array para los callbacks asíncronos de subida.
  const photosRef = useRef(photos);
  useLayoutEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // Revoca los object URLs creados al desmontar para no fugar memoria.
  const created = useRef<string[]>([]);
  useEffect(() => {
    const urls = created.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  function mark(setter: typeof setUploading, id: string, on: boolean) {
    setter((s) => {
      const n = new Set(s);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
  }

  async function addFiles(files: FileList | null) {
    if (!files || !files.length) return;

    const incoming = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((f) => {
        const src = URL.createObjectURL(f);
        created.current.push(src);
        return { file: f, photo: { id: genId(), src, caption: "", isCover: false } as DraftPhoto };
      });
    if (!incoming.length) return;

    const merged = [...photosRef.current, ...incoming.map((i) => i.photo)];
    if (!merged.some((p) => p.isCover) && merged.length) merged[0].isCover = true;
    onChange(merged);

    for (const { file, photo } of incoming) {
      mark(setUploading, photo.id, true);
      try {
        const res = await fetch("/api/admin/property-photo", {
          method: "POST",
          body: buildFormData(await reducirFoto(file)),
        });
        if (!res.ok) throw new Error("upload");
        const { url } = (await res.json()) as { url: string };
        onChange(photosRef.current.map((p) => (p.id === photo.id ? { ...p, src: url } : p)));
        URL.revokeObjectURL(photo.src);
      } catch {
        // La subida falló: se quita la foto para no persistir un preview local
        // inservible (blob:) que quedaría roto al recargar.
        onChange(photosRef.current.filter((p) => p.id !== photo.id));
        URL.revokeObjectURL(photo.src);
        alert(`No se pudo subir "${file.name}". Usa una imagen JPG o PNG e intenta de nuevo.`);
      } finally {
        mark(setUploading, photo.id, false);
      }
    }
  }

  function buildFormData(file: File): FormData {
    const fd = new FormData();
    fd.append("file", file);
    return fd;
  }

  function remove(id: string) {
    const wasCover = photos.find((p) => p.id === id)?.isCover;
    const left = photos.filter((p) => p.id !== id);
    if (wasCover && left.length) left[0].isCover = true;
    onChange(left);
    mark(setUploading, id, false);
  }

  function setCover(id: string) {
    onChange(photos.map((p) => ({ ...p, isCover: p.id === id })));
  }

  function setCaption(id: string, caption: string) {
    onChange(photos.map((p) => (p.id === id ? { ...p, caption } : p)));
  }

  function reorder(to: number) {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from === null || from === to) return;
    const next = [...photos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragOver ? "border-brand bg-brand-light" : "border-line bg-surface hover:border-brand/40"
        }`}
      >
        <UploadCloud className="h-6 w-6 text-brand" />
        <p className="text-[0.9rem] font-semibold text-navy">
          Arrastra fotos aquí o haz clic para subir
        </p>
        <p className="text-[0.78rem] text-ink">JPG o PNG. La primera será la portada; después puedes elegir otra.</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {photos.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => {
            const isUploading = uploading.has(p.id);
            return (
              <li
                key={p.id}
                draggable
                onDragStart={() => (dragIndex.current = i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => reorder(i)}
                className="group relative overflow-hidden rounded-lg border-2 border-line bg-white"
              >
                <div className="relative aspect-[4/3]">
                  {/* No es <button> para que la foto se pueda seguir arrastrando en todos los navegadores. */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={`Ver en grande la foto ${i + 1}`}
                    onClick={() => setViendo(p.id)}
                    onKeyDown={(e) => {
                      if (e.key !== "Enter" && e.key !== " ") return;
                      e.preventDefault();
                      setViendo(p.id);
                    }}
                    className="absolute inset-0 cursor-zoom-in"
                  >
                    <Image src={p.src} alt={p.caption || "Foto"} fill sizes="200px" className="object-cover" unoptimized />
                    <span className="absolute bottom-1.5 right-1.5 inline-flex h-7 items-center gap-1.5 rounded-md bg-white/90 px-2 text-[0.75rem] font-semibold text-navy">
                      <Maximize2 className="h-3.5 w-3.5" /> Ver
                    </span>
                  </div>
                  {p.isCover && (
                    <span className="pointer-events-none absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-brand px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wider text-white">
                      <Star className="h-3 w-3 fill-current" />
                      Portada
                    </span>
                  )}
                  {isUploading && (
                    <span className="absolute inset-0 grid place-items-center bg-navy/45 text-white">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </span>
                  )}
                  <span className="absolute right-1.5 top-1.5 flex items-center gap-1">
                    {!p.isCover && (
                      <button
                        type="button"
                        onClick={() => setCover(p.id)}
                        title="Marcar como portada"
                        className="grid h-7 w-7 place-items-center rounded-md bg-white/90 text-ink transition-colors hover:text-brand"
                      >
                        <Star className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(p.id)}
                      title="Eliminar"
                      className="grid h-7 w-7 place-items-center rounded-md bg-white/90 text-ink transition-colors hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                  <span className="absolute bottom-1.5 left-1.5 grid h-6 w-6 cursor-grab place-items-center rounded-md bg-white/90 text-ink/70">
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                </div>
                <input
                  value={p.caption}
                  onChange={(e) => setCaption(p.id, e.target.value)}
                  aria-label={`Título de la foto ${i + 1}`}
                  placeholder="Título. Ej.: Fachada"
                  className="w-full border-t border-line bg-white px-2.5 py-2 text-[0.78rem] text-navy text-ellipsis outline-none placeholder:text-ink/40 focus:bg-surface"
                />
              </li>
            );
          })}
        </ul>
      )}
      {viendo && photos.some((p) => p.id === viendo) && (
        <VisorFotos photos={photos} actual={viendo} onVer={setViendo} onPortada={setCover} onCerrar={() => setViendo(null)} />
      )}
    </div>
  );
}
