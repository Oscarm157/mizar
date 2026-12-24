"use client";

import { useHydrated } from "@/lib/use-client-store";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X } from "lucide-react";

/**
 * Shell de modal del panel. Renderiza en un portal al body para escapar
 * ancestros con overflow/transform. Cierra con Esc y click fuera; bloquea el
 * scroll del body mientras está abierto.
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 440,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidth?: number;
}) {
  const mounted = useHydrated();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const target = panel.querySelector<HTMLElement>(
      "input:not([disabled]), select, textarea"
    );
    target?.focus();
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          style={{ background: "rgba(10,16,32,0.55)" }}
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div className="flex min-h-full items-center justify-center p-4">
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.985 }}
              transition={{ type: "spring", stiffness: 360, damping: 30 }}
              style={{ maxWidth }}
              className="w-full rounded-2xl border-2 border-line bg-white p-6 shadow-card-float"
              onMouseDown={(e) => e.stopPropagation()}
            >
              {title && (
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="font-display text-[20px] font-semibold tracking-tight text-navy">
                    {title}
                  </h2>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar"
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-surface hover:text-navy"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              )}
              {children}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
