import { CONSENT_STORAGE_KEY, GA_IDS, GTM_ID } from "@/lib/analytics";

// Consent Mode v2: valores por defecto ANTES de que cargue cualquier tag. Va en
// el <head> del layout raíz como script inline (síncrono), que es lo que pide
// Google. Si el visitante ya decidió en otra visita, arranca con su decisión.
export default function ConsentDefault() {
  if (GA_IDS.length === 0 && !GTM_ID) return null;
  const code = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
var c = null;
try { c = JSON.parse(localStorage.getItem('${CONSENT_STORAGE_KEY}') || 'null'); } catch (e) {}
gtag('consent', 'default', {
  ad_storage: c && c.marketing ? 'granted' : 'denied',
  ad_user_data: c && c.marketing ? 'granted' : 'denied',
  ad_personalization: c && c.marketing ? 'granted' : 'denied',
  analytics_storage: c && c.analytics ? 'granted' : 'denied',
  functionality_storage: 'granted',
  security_storage: 'granted',
  wait_for_update: 500
});`;
  return <script id="consent-mode-default" dangerouslySetInnerHTML={{ __html: code }} />;
}
