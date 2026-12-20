"use client";

import { usePathname } from "next/navigation";

import { useHydrated, useLocalStorage } from "@/lib/use-client-store";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  CONSENT_STORAGE_KEY,
  saveConsent,
  type Consent,
} from "@/lib/analytics";

function applyConsent(consent: Consent) {
  saveConsent(consent);
  // Notifica a <Analytics/> en la misma pestaña.
  window.dispatchEvent(new Event("mizar:consent"));
  // Consent Mode v2 update.
  if (typeof window.gtag === "function") {
    const granted = consent.analytics ? "granted" : "denied";
    const adGranted = consent.marketing ? "granted" : "denied";
    window.gtag("consent", "update", {
      analytics_storage: granted,
      ad_storage: adGranted,
      ad_user_data: adGranted,
      ad_personalization: adGranted,
    });
  }
}

export default function ConsentBanner() {
  const stored = useLocalStorage(CONSENT_STORAGE_KEY, ["mizar:consent"]);
  const hydrated = useHydrated();
  const [closed, setClosed] = useState(false);
  // El panel interno no lleva banner: es para el equipo, no para visitantes.
  const isAdmin = usePathname()?.startsWith("/admin") ?? false;
  const open = hydrated && !closed && stored === null && !isAdmin;
  const setOpen = (v: boolean) => setClosed(!v);
  const reduceMotion = useReducedMotion();

  function decide(analytics: boolean, marketing: boolean) {
    applyConsent({ essential: true, analytics, marketing });
    setOpen(false);
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="false"
          aria-label="Preferencias de cookies"
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-[4.5rem] z-[95] px-3 md:bottom-0 md:right-auto md:max-w-md md:px-6 md:pb-6"
        >
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-line bg-white p-4 shadow-[0_18px_60px_-24px_rgba(10,16,32,0.35)]">
            <div className="text-[0.85rem] leading-snug text-ink">
              <p className="mb-1 font-semibold text-navy">Cookies y medición</p>
              <p>
                Usamos cookies esenciales para que el sitio funcione y, con tu
                permiso, analítica y medición de campañas. Puedes cambiar tu
                elección cuando quieras.{" "}
                <Link
                  href="/cookies"
                  className="font-semibold text-brand underline-offset-2 hover:underline"
                >
                  Aviso de privacidad
                </Link>
                .
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => decide(false, false)}
                className="cursor-pointer rounded-lg border-2 border-line bg-white px-2 py-2.5 text-[0.82rem] font-semibold text-navy transition-colors hover:bg-surface"
              >
                Rechazar
              </button>
              <button
                type="button"
                onClick={() => decide(false, false)}
                className="cursor-pointer rounded-lg border-2 border-line bg-white px-2 py-2.5 text-[0.82rem] font-semibold text-navy transition-colors hover:bg-surface"
              >
                Solo esenciales
              </button>
              <button
                type="button"
                onClick={() => decide(true, true)}
                className="cursor-pointer rounded-lg bg-navy px-2 py-2.5 text-[0.82rem] font-semibold text-white transition-colors hover:bg-brand-dark"
              >
                Aceptar
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
