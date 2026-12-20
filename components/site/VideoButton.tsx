"use client";

import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";

/** Botón que abre un video propio (mp4) en una ventana, sin salir de la página. */
export default function VideoButton({
  src,
  poster,
  label = "Ver video",
  className = "",
}: {
  src: string;
  poster?: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-white">
          <Play className="h-3.5 w-3.5 translate-x-px fill-current" />
        </span>
        {label}
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-navy/85 p-4"
        >
          <button
            type="button"
            aria-label="Cerrar video"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full bg-white text-navy"
          >
            <X className="h-5 w-5" />
          </button>
          <video
            src={src}
            poster={poster}
            controls
            autoPlay
            playsInline
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] max-w-full rounded-2xl bg-black shadow-card-float"
          />
        </div>
      )}
    </>
  );
}
