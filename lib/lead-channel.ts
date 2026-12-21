import { sql } from "drizzle-orm";
import { leads } from "./schema";

// Versión SQL de canalOf (lib/lead-canal.ts), para agrupar y filtrar en el CRM.
export { canalOf, CANALES_MANUALES, type CanalInput } from "./lead-canal";

/** Misma regla en SQL, para agrupar en el dashboard. */
export const canalSql = sql<string>`case
  when lower(coalesce(${leads.utmSource}, '')) like '%tiktok%' then 'TikTok'
  when lower(coalesce(${leads.utmSource}, '')) ~ '(facebook|^fb|instagram|^ig$|meta)' then 'Meta'
  when lower(coalesce(${leads.utmSource}, '')) = 'lona' then
    trim('Lona ' || coalesce(regexp_replace(${leads.utmCampaign}, '^lona-?', '', 'i'), ''))
  when lower(coalesce(${leads.utmSource}, '')) = 'organico' then 'Google orgánico'
  when lower(coalesce(${leads.utmSource}, '')) like '%google%' then 'Google Ads'
  when lower(coalesce(${leads.utmSource}, '')) = 'whatsapp' then 'WhatsApp'
  when lower(coalesce(${leads.utmSource}, '')) = 'llamada' then 'Llamada'
  when lower(coalesce(${leads.utmSource}, '')) = 'referido' then 'Referido'
  when lower(coalesce(${leads.utmSource}, '')) = 'oficina' then 'Visita a oficina'
  when ${leads.source} = 'manual' then 'Manual'
  when coalesce(${leads.utmSource}, '') in ('', 'directo') or lower(${leads.utmSource}) like '%vercel%' then 'Directo'
  else ${leads.utmSource}
end`;
