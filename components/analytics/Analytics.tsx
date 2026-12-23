"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { CONSENT_STORAGE_KEY, FACEBOOK_PIXEL_ID, GA_IDS, GTM_ID, TIKTOK_PIXEL_ID, trackEvent } from "@/lib/analytics";
import { useLocalStorage } from "@/lib/use-client-store";

// Medición con Consent Mode v2 en modo avanzado: GA y GTM cargan siempre con
// todo DENIED (pings sin cookies que GA usa para modelar), y el banner hace
// `consent update` cuando el visitante acepta. Los pixeles de Meta y TikTok solo
// cargan con consentimiento de marketing. El panel (/admin) no se mide.
export default function Analytics() {
  // Se re-renderiza al aceptar en el banner (evento mizar:consent) o en otra pestaña.
  const enPanel = usePathname().startsWith("/admin");

  // Un solo escucha para todos los botones de WhatsApp, teléfono y correo del sitio.
  useEffect(() => {
    if (enPanel) return;
    const alClic = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      const evento = /^https:\/\/(wa\.me|api\.whatsapp\.com|wa\.link)\//.test(href)
        ? "contact_whatsapp"
        : href.startsWith("tel:")
          ? "contact_phone"
          : href.startsWith("mailto:")
            ? "contact_email"
            : null;
      if (evento) trackEvent(evento, { pagina: window.location.pathname });
    };
    document.addEventListener("click", alClic, true);
    return () => document.removeEventListener("click", alClic, true);
  }, [enPanel]);

  const raw = useLocalStorage(CONSENT_STORAGE_KEY, ["mizar:consent"]);
  let marketingOn = false;
  try {
    marketingOn = Boolean(raw && (JSON.parse(raw) as { marketing?: boolean }).marketing);
  } catch {
    marketingOn = false;
  }

  const hasGoogle = GA_IDS.length > 0 || Boolean(GTM_ID);
  const hasPixel = Boolean(FACEBOOK_PIXEL_ID);
  const hasTikTok = Boolean(TIKTOK_PIXEL_ID);
  if (enPanel || (!hasGoogle && !hasPixel && !hasTikTok)) return null;

  return (
    <>

      {GA_IDS.length > 0 && (
        <>
          <Script
            id="ga4-src"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_IDS[0]}`}
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              gtag('js', new Date());
              ${GA_IDS.map((id) => `gtag('config', '${id}');`).join("\n")}
            `}
          </Script>
        </>
      )}

      {GTM_ID && (
        <Script id="gtm" strategy="afterInteractive">
          {`
            (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${GTM_ID}');
          `}
        </Script>
      )}

      {hasPixel && marketingOn && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${FACEBOOK_PIXEL_ID}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}

      {hasTikTok && marketingOn && (
        <Script id="tiktok-pixel" strategy="afterInteractive">
          {`
            !function (w, d, t) {
              w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];
              ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"];
              ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};
              for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);
              ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};
              ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js";
              ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};
              var o=d.createElement("script");o.type="text/javascript";o.async=!0;o.src=r+"?sdkid="+e+"&lib="+t;
              var a=d.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};
              ttq.load('${TIKTOK_PIXEL_ID}');
              ttq.page();
            }(window, document, 'ttq');
          `}
        </Script>
      )}
    </>
  );
}
