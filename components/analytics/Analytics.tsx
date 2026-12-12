"use client";

import Script from "next/script";
import { CONSENT_STORAGE_KEY, FACEBOOK_PIXEL_ID, GA_IDS, GTM_ID } from "@/lib/analytics";
import { useLocalStorage } from "@/lib/use-client-store";

// Medición con Consent Mode v2 en modo avanzado: GA y GTM cargan siempre con
// todo DENIED (pings sin cookies que GA usa para modelar), y el banner hace
// `consent update` cuando el visitante acepta. El Pixel de Meta solo carga con
// consentimiento de marketing.
export default function Analytics() {
  // Se re-renderiza al aceptar en el banner (evento mizar:consent) o en otra pestaña.
  const raw = useLocalStorage(CONSENT_STORAGE_KEY, ["mizar:consent"]);
  let marketingOn = false;
  try {
    marketingOn = Boolean(raw && (JSON.parse(raw) as { marketing?: boolean }).marketing);
  } catch {
    marketingOn = false;
  }

  const hasGoogle = GA_IDS.length > 0 || Boolean(GTM_ID);
  const hasPixel = Boolean(FACEBOOK_PIXEL_ID);
  if (!hasGoogle && !hasPixel) return null;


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
    </>
  );
}
