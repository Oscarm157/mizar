"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle, Phone, X, Calculator } from "lucide-react";
import Link from "next/link";
import LeadForm from "./LeadForm";
import { captureAttribution } from "@/lib/attribution";
import { openChat, type LeadContext } from "@/lib/ui-events";

// Overlays globales del sitio público: modal de lead (se abre con openLead()),
// barra fija de acciones en celular y captura de atribución (UTM / QR de lona).
export default function SiteOverlays({ waHref, telHref }: { waHref: string; telHref: string }) {
  const pathname = usePathname() ?? "";
  const [lead, setLead] = useState<LeadContext | null>(null);

  useEffect(() => {
    captureAttribution();
  }, []);

  useEffect(() => {
    const onLead = (e: Event) => setLead((e as CustomEvent<LeadContext>).detail ?? {});
    window.addEventListener("mizar:lead", onLead);
    return () => window.removeEventListener("mizar:lead", onLead);
  }, []);

  useEffect(() => {
    document.body.style.overflow = lead ? "hidden" : "";
  }, [lead]);

  useEffect(() => {
    const onWa = () => window.open(waHref, "_blank", "noopener,noreferrer");
    window.addEventListener("mizar:whatsapp", onWa);
    return () => window.removeEventListener("mizar:whatsapp", onWa);
  }, [waHref]);

  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      <AnimatePresence>
        {lead && (
          <motion.div
            className="fixed inset-0 z-[120] flex items-end justify-center bg-ink-900/60 backdrop-blur-sm sm:items-center sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLead(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={lead.title ?? "Contacto"}
              className="max-h-[92dvh] w-full overflow-y-auto rounded-t-[1.75rem] bg-white p-5 sm:max-w-lg sm:rounded-[1.75rem] sm:p-7"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[1.3rem] font-bold leading-tight text-navy">{lead.title ?? "Hablemos"}</p>
                  {lead.propiedad && <p className="mt-1 text-[0.88rem] text-ink">{lead.propiedad}</p>}
                </div>
                <button type="button" onClick={() => setLead(null)} aria-label="Cerrar" className="rounded-full p-2 text-ink hover:bg-surface">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <LeadForm
                interes={lead.interes}
                propiedad={lead.propiedad}
                propertyId={lead.propertyId}
                mensaje={lead.mensaje}
                perfil={lead.perfil}
                descarga={lead.descarga}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Barra de acciones en celular: lo que más convierte siempre a un toque. */}
      <nav
        aria-label="Acciones rápidas"
        className="fixed inset-x-0 bottom-0 z-[80] grid grid-cols-4 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <a href={waHref} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold text-[#128c4a]">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
            <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 004.79 1.22c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm4.52 11.86c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.98-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.16 0-.43.06-.66.31-.22.25-.86.85-.86 2.07s.89 2.4 1.01 2.56c.12.16 1.75 2.67 4.23 3.74 2.07.82 2.49.65 2.94.61.45-.04 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z" />
          </svg>
          WhatsApp
        </a>
        <button type="button" onClick={() => openChat()} className="flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold text-navy">
          <MessageCircle className="h-6 w-6 text-accent" />
          Mariana
        </button>
        <Link href="/calculadora" className="flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold text-navy">
          <Calculator className="h-6 w-6 text-violet" />
          Calcular
        </Link>
        <a href={telHref} className="flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] font-semibold text-navy">
          <Phone className="h-6 w-6 text-violet" />
          Llamar
        </a>
      </nav>
    </>
  );
}
