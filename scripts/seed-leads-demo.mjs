// Leads de DEMO para revisar el CRM (dashboard, canales, tablero). Solo para
// local o preview: NO correr contra la base de producción.
// Uso: node scripts/seed-leads-demo.mjs        (agrega 18 leads marcados [demo])
//      node scripts/seed-leads-demo.mjs --clean (borra los leads [demo])
import { sql, end } from "./_sql.mjs";

const TAG = "[demo]";

if (process.argv.includes("--clean")) {
  const rows = await sql`delete from leads where name like ${"%" + TAG} returning id`;
  console.log(`Leads demo eliminados: ${rows.length}`);
  await end();
  process.exit(0);
}

const [admin] = await sql`select id from users where role = 'admin' order by created_at limit 1`;
const [venados] = await sql`select id, title from properties where slug = 'los-venados'`;

// d = días atrás. s = status. utm = [source, medium, campaign].
const LEADS = [
  { n: "Andrea Salazar", p: "6641234501", src: "form", utm: ["tiktok", "paid", "venados-dic"], s: "new", d: 0, q: { perfil: "Inversionista", interes: "Lote con financiamiento", presupuesto: "4,000 USD de enganche" } },
  { n: "Jorge Medina", p: "6649876502", src: "chat", utm: ["meta", "paid", "venados-reels"], s: "contacted", d: 1, q: { perfil: "Inversionista", interes: "Lote con financiamiento", ubicacion: "Tijuana", formaPago: "Financiamiento 120 meses", urgencia: "Este mes", resumen: "Busca 2 lotes en Los Venados para plusvalía." } },
  { n: "Grupo Inmobiliario Costa", p: "6645550103", src: "form", utm: ["meta", "paid", "brokers"], s: "following_up", d: 2, q: { perfil: "Broker", interes: "Lote con financiamiento", empresa: "Costa Bienes Raíces" } },
  { n: "Lucía Herrera", p: "6643332204", src: "form", utm: ["lona", "qr", "lona-03"], s: "new", d: 2, q: { perfil: "Comprador para vivir", interes: "Lote con financiamiento" } },
  { n: "Ramón Ortiz", p: "6641110005", src: "chat", utm: ["tiktok", "paid", "venados-dic"], s: "following_up", d: 3, q: { perfil: "Inversionista", interes: "Lote con financiamiento", presupuesto: "300 USD al mes", resumen: "Quiere visitar el sábado." } },
  { n: "Daniela Ruiz", p: "3312223306", src: "form", utm: ["organico", null, null], s: "contacted", d: 4, q: { perfil: "Comprador para vivir", interes: "Casa o depa con entrega inmediata", ubicacion: "Jalisco" } },
  { n: "Óscar Lozano", p: "6649990007", src: "form", utm: ["lona", "qr", "lona-07"], s: "following_up", d: 5, q: { perfil: "Inversionista", interes: "Lote con financiamiento" } },
  { n: "Mariana Pineda", p: "5554443308", src: "chat", utm: ["directo", null, null], s: "new", d: 5, q: { perfil: "Inversionista", interes: "Cesión de derechos", ubicacion: "Estado de México", formaPago: "Contado" } },
  { n: "Héctor Valdez", p: "6647778809", src: "manual", utm: ["whatsapp", "manual", null], s: "proposal", d: 7, q: { perfil: "Inversionista", interes: "Lote con financiamiento" } },
  { n: "Patricia Gómez", p: "4491112210", src: "form", utm: ["google", "cpc", "terrenos-ags"], s: "contacted", d: 8, q: { perfil: "Comprador para vivir", interes: "Terreno o macrolote", ubicacion: "Aguascalientes" } },
  { n: "Bienes Raíces Norte", p: "6642223311", src: "manual", utm: ["referido", "manual", null], s: "won", d: 12, q: { perfil: "Broker", interes: "Lote con financiamiento", empresa: "BR Norte" } },
  { n: "Sofía Treviño", p: "8183334412", src: "form", utm: ["tiktok", "paid", "venados-dic"], s: "lost", d: 13, q: { perfil: "Inversionista", interes: "Lote con financiamiento" } },
  { n: "Alberto Núñez", p: "6646665513", src: "chat", utm: ["meta", "paid", "venados-reels"], s: "won", d: 15, q: { perfil: "Inversionista", interes: "Lote con financiamiento", resumen: "Apartó lote 12 de la manzana 4." } },
  { n: "Karla Castillo", p: "6645554414", src: "form", utm: ["lona", "qr", "lona-03"], s: "contacted", d: 16, q: { perfil: "Comprador para vivir", interes: "Lote con financiamiento" } },
  { n: "Fernando Ibarra", p: "9981112215", src: "form", utm: ["meta", "paid", "entregas-qroo"], s: "new", d: 18, q: { perfil: "Inversionista", interes: "Casa o depa con entrega inmediata", ubicacion: "Quintana Roo" } },
  { n: "Verónica León", p: "6643339916", src: "chat", utm: ["tiktok", "paid", "venados-dic"], s: "following_up", d: 20, q: { perfil: "Inversionista", interes: "Lote con financiamiento", urgencia: "1 a 3 meses" } },
  { n: "Ricardo Fuentes", p: "6648887717", src: "manual", utm: ["llamada", "manual", null], s: "contacted", d: 22, q: { perfil: "Comprador para vivir", interes: "Lote con financiamiento" } },
  { n: "Elena Márquez", p: "6644445518", src: "form", utm: ["directo", null, null], s: "new", d: 25, q: { perfil: "Broker", interes: "Cesión de derechos" } },
];

let n = 0;
for (const l of LEADS) {
  const created = new Date(Date.now() - l.d * 86400000 - Math.floor(Math.random() * 6) * 3600000);
  const closed = l.s === "won" || l.s === "lost" ? new Date(created.getTime() + 5 * 86400000) : null;
  const isVenados = l.q.interes === "Lote con financiamiento" && venados;
  const value = l.s === "won" ? 40000 * 18 : null; // ~lote de 160 m² en MXN aprox.
  const [row] = await sql`
    insert into leads (name, phone, source, status, qualification, property_id, assigned_to,
                       utm_source, utm_medium, utm_campaign, value_amount, closed_at, created_at, updated_at)
    values (${l.n + " " + TAG}, ${l.p}, ${l.src}, ${l.s},
            ${JSON.stringify(isVenados ? { ...l.q, propiedad: venados.title } : l.q)},
            ${isVenados ? venados.id : null}, ${admin?.id ?? null},
            ${l.utm[0]}, ${l.utm[1]}, ${l.utm[2]}, ${value}, ${closed}, ${created}, ${created})
    returning id`;
  await sql`insert into lead_events (lead_id, kind, detail, created_at)
            values (${row.id}, ${"created"}, ${l.src === "chat" ? "Lead desde el asesor IA" : l.src === "manual" ? "Lead creado manualmente" : "Lead desde el formulario"}, ${created})`;
  n++;
}
console.log(`Leads demo creados: ${n}`);
await end();
