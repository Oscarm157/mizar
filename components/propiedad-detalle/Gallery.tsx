"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { Camera, ChevronLeft, ChevronRight, X, Maximize2 } from "lucide-react";
export type GalleryItem = { src: string; alt: string; caption?: string };

export default function Gallery({ gallery }: { gallery: GalleryItem[] }) {
  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const go = (dir: number) =>
    setActive((a) => (a + dir + gallery.length) % gallery.length);

  const current = gallery[active];

  // Keyboard navigation
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lightboxOpen, gallery.length]);

  // Lock body scroll when lightbox is open
  useEffect(() => {
    if (lightboxOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [lightboxOpen]);

  return (
    <>
      <div>
        {/* Main image */}
        <div
          onClick={() => setLightboxOpen(true)}
          className="relative aspect-[16/11] cursor-pointer overflow-hidden rounded-2xl border border-line bg-surface lg:aspect-auto lg:h-[min(58vh,34rem)]"
        >
          <Image
            src={current.src}
            alt={current.alt}
            fill
            sizes="(max-width: 1024px) 100vw, 640px"
            className="object-cover"
            priority
          />

          {gallery.length > 1 && (
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[0.74rem] font-semibold text-navy shadow-sm">
              <Camera className="h-3.5 w-3.5 text-brand" />
              {active + 1} / {gallery.length}
            </span>
          )}

          {/* Fullscreen button */}
          <button
            aria-label="Ver en pantalla completa"
            onClick={(e) => { e.stopPropagation(); setLightboxOpen(true); }}
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-navy shadow-md transition-colors hover:text-brand"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          {/* Título de la foto (editable por el gestor) */}
          {current.caption && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy/80 to-transparent px-4 pb-3.5 pt-12">
              <p className="text-[0.86rem] font-medium text-white">
                {current.caption}
              </p>
            </div>
          )}

          {gallery.length > 1 && (
            <>
              <button
                aria-label="Anterior"
                onClick={(e) => { e.stopPropagation(); go(-1); }}
                className="absolute left-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-navy shadow-md transition-colors hover:text-brand"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                aria-label="Siguiente"
                onClick={(e) => { e.stopPropagation(); go(1); }}
                className="absolute right-4 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-navy shadow-md transition-colors hover:text-brand"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnails */}
        {gallery.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-3">
            {gallery.map((g, i) => (
              <button
                key={g.src}
                onClick={() => setActive(i)}
                aria-label={g.alt}
                className={`relative aspect-[4/3] overflow-hidden rounded-lg border transition ${
                  i === active
                    ? "border-brand ring-2 ring-brand/30"
                    : "border-line hover:border-brand/40"
                }`}
              >
                <Image
                  src={g.src}
                  alt={g.alt}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            key="lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setLightboxOpen(false)}
          >
            {/* Close */}
            <button
              aria-label="Cerrar"
              onClick={() => setLightboxOpen(false)}
              className="absolute right-5 top-5 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Counter */}
            <span className="absolute left-5 top-5 z-10 text-[0.8rem] font-semibold text-white/70">
              {active + 1} / {gallery.length}
            </span>

            {/* Image container with swipe */}
            <motion.div
              key={active}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="relative h-full max-h-[80vh] w-full max-w-5xl"
              // La foto va "contenida" dentro de este recuadro: solo el área que
              // de verdad ocupa la foto evita el cierre; las franjas vacías cierran.
              onClick={(e) => {
                const img = e.currentTarget.querySelector("img");
                if (!img || !img.naturalWidth) return e.stopPropagation();
                const box = e.currentTarget.getBoundingClientRect();
                const k = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
                const w = img.naturalWidth * k;
                const h = img.naturalHeight * k;
                const x = e.clientX - (box.left + (box.width - w) / 2);
                const y = e.clientY - (box.top + (box.height - h) / 2);
                if (x >= 0 && x <= w && y >= 0 && y <= h) e.stopPropagation();
              }}
              drag={gallery.length > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.1}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);
                if (info.offset.x > 60) go(-1);
              }}
            >
              <Image
                src={current.src}
                alt={current.alt}
                fill
                sizes="90vw"
                className="object-contain"
                priority
              />
            </motion.div>

            {/* Caption */}
            {current.caption && (
              <p className="absolute inset-x-0 bottom-6 z-10 text-center text-[0.86rem] font-medium text-white/80">
                {current.caption}
              </p>
            )}

            {/* Nav arrows */}
            {gallery.length > 1 && (
              <>
                <button
                  aria-label="Anterior"
                  onClick={(e) => { e.stopPropagation(); go(-1); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  aria-label="Siguiente"
                  onClick={(e) => { e.stopPropagation(); go(1); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
