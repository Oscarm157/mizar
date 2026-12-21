"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import LeadForm from "./LeadForm";
import { captureAttribution } from "@/lib/attribution";
import { openChat, type LeadContext } from "@/lib/ui-events";

// Overlays globales del sitio público: modal de lead (se abre con openLead()),
// barra fija de acciones en celular y captura de atribución (UTM / QR de lona).
export default function SiteOverlays({ waHref }: { waHref: string; telHref?: string }) {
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

      {/* Celular: dos accesos flotantes y discretos, WhatsApp y Mariana. */}
      <div className="fixed bottom-4 right-4 z-[80] flex flex-col items-center gap-3 pb-[env(safe-area-inset-bottom)] md:hidden">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Escribir por WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full shadow-card-float"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/marca/whatsapp.webp" alt="" width={48} height={48} className="h-12 w-12" />
        </a>
        <button
          type="button"
          onClick={() => openChat()}
          aria-label="Chatear con la asesora Mariana"
          className="relative flex h-12 w-12 items-center justify-center rounded-full border-2 border-navy bg-white shadow-card-float"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/marca/mariana.webp" alt="" width={44} height={44} className="h-full w-full rounded-full object-cover" />
          <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22c55e]" />
        </button>
      </div>
    </>
  );
}
