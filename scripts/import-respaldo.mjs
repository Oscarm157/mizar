// Importa el respaldo de Webflow (mizar-respaldo/) a la base de datos y a public/img.
//
//   node --env-file=.env.local scripts/import-respaldo.mjs /ruta/a/mizar-respaldo
//
// - Convierte cada foto a WebP (máx. 1600 px) en public/img/propiedades/<slug>.webp
// - Las propiedades con "entrega inmediata" en el sitio viejo pasan a esa pestaña;
//   el resto queda como cesión de derechos.
// - Siembra la tabla `estados` (32) y activa los que tienen inventario o foto.
// - Crea el desarrollo Los Venados con los datos de la reunión (sin fotos aún).
// Es idempotente: vuelve a correrlo y actualiza por slug.
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import sharp from "sharp";

const SRC = process.argv[2];
if (!SRC || !fs.existsSync(path.join(SRC, "datos/propiedades.json"))) {
  console.error("Uso: node --env-file=.env.local scripts/import-respaldo.mjs /ruta/a/mizar-respaldo");
  process.exit(1);
}
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT_PROPS = path.join(ROOT, "public/img/propiedades");
const OUT_STATES = path.join(ROOT, "public/img/estados");
fs.mkdirSync(OUT_PROPS, { recursive: true });
fs.mkdirSync(OUT_STATES, { recursive: true });

const props = JSON.parse(fs.readFileSync(path.join(SRC, "datos/propiedades.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(SRC, "imagenes/manifest.json"), "utf8"));
const fileByUrl = new Map(manifest.filter((m) => m.ok).map((m) => [m.url, m.archivo]));

const ESTADO_FIX = { cdmx: "ciudad-de-mexico" };
const money = (s) => {
  const d = String(s ?? "").replace(/[^\d]/g, "");
  return d ? Number(d) : null;
};
const titleCase = (s) =>
  s
    .toLowerCase()
    .replace(/(^|\s|-)(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
    .replace(/\bDe\b/g, "de")
    .replace(/\bDel\b/g, "del");

async function toWebp(srcRel, outFile, width) {
  const src = path.join(SRC, srcRel);
  if (!fs.existsSync(src)) return false;
  await sharp(src).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 78 }).toFile(outFile);
  return true;
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

let n = 0;
for (const [i, p] of props.entries()) {
  const slug = p.id;
  const foto = p.fotos?.[0];
  const rel = foto ? fileByUrl.get(foto) : null;
  let image = "/img/placeholder-propiedad.svg";
  if (rel && (await toWebp(rel, path.join(OUT_PROPS, `${slug}.webp`), 1600))) {
    image = `/img/propiedades/${slug}.webp`;
  }
  const entrega = p.aparece_en.includes("remates-bancarios-entrega-inmediata");
  const construccion = Number(p.construccion_m2) || null;
  const esTerreno = /terreno/i.test(p.nombre) || !construccion;
  const [rec, est, ban] = p.recamaras_banos ?? [];
  const moneda = /usd/i.test(p.precio_remate) ? "USD" : "MXN";
  const estado = ESTADO_FIX[p.estado] ?? p.estado;

  await client.query(
    `insert into properties (slug, status, categoria, tipo, title, estado, city, terreno_m2, construccion_m2,
       recamaras, banos, estacionamientos, moneda, precio, valor_estimado, descuento_pct, etapa_legal,
       destacado, sort, image, financiamiento)
     values ($1,'published',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,false)
     on conflict (slug) do update set categoria=excluded.categoria, tipo=excluded.tipo, title=excluded.title,
       estado=excluded.estado, city=excluded.city, terreno_m2=excluded.terreno_m2,
       construccion_m2=excluded.construccion_m2, recamaras=excluded.recamaras, banos=excluded.banos,
       estacionamientos=excluded.estacionamientos, moneda=excluded.moneda, precio=excluded.precio,
       valor_estimado=excluded.valor_estimado, descuento_pct=excluded.descuento_pct,
       etapa_legal=excluded.etapa_legal, destacado=excluded.destacado, sort=excluded.sort,
       image=excluded.image, updated_at=now()`,
    [
      slug,
      entrega ? "entrega-inmediata" : "cesion",
      esTerreno ? "terreno" : "casa",
      p.nombre.trim(),
      estado,
      titleCase(p.ciudad.trim()),
      Number(p.terreno_m2) || null,
      construccion,
      Number(rec) || null,
      Number(ban) ? String(ban) : null,
      Number(est) || null,
      moneda,
      money(p.precio_remate),
      money(p.valor_estimado),
      money(p.descuento),
      p.etapa.replace(/ /g, " ").trim(),
      p.aparece_en.includes("inicio"),
      i,
      image,
    ]
  );
  n++;
}
console.log(`Propiedades importadas: ${n}`);

// ---- Los Venados (datos de la reunión del 10 dic 2026) ----
await client.query(
  `insert into properties (slug, status, categoria, tipo, title, estado, city, zona, desarrollo, terreno_m2,
     moneda, precio_m2, financiamiento, enganche_pct, plazo_meses, plusvalia_pct, destacado, sort, image,
     description, features)
   values ('los-venados','published','desarrollo','lote','Lotes Los Venados','baja-california','Tijuana',
     'Cerro de los Venados, salida a Tecate','Los Venados',160,'USD',250,true,10,120,null,true,-1,
     '/img/placeholder-desarrollo.svg',$1,$2)
   on conflict (slug) do nothing`,
  [
    "Lotes urbanizados en Tijuana, en la zona de la salida a Tecate, cerca de Rancho Casián. Enganche de 10% y el resto hasta en 120 mensualidades directas con el desarrollador. Escritura en orden, no es ejido. Manzana 1 con lotes comerciales.",
    JSON.stringify([
      "Enganche desde 10%",
      "Hasta 10 años para pagar",
      "La mayoría de los lotes mide 160 m²",
      "Lotes comerciales en manzana 1",
      "Servicios a pie de lote",
    ]),
  ]
);

// ---- Estados ----
const STATES = [
  ["aguascalientes", "Aguascalientes", "Remates_Bancarios_Aguascalientes.webp"],
  ["baja-california", "Baja California", "Remates_Bancarios_BajaCalifornia.webp"],
  ["baja-california-sur", "Baja California Sur", null],
  ["campeche", "Campeche", "Remates_Bancarios_Campeche.webp"],
  ["chiapas", "Chiapas", null],
  ["chihuahua", "Chihuahua", "remates-bancarios-chihuahua.webp"],
  ["ciudad-de-mexico", "Ciudad de México", null],
  ["coahuila", "Coahuila", "Coahuila.webp"],
  ["colima", "Colima", null],
  ["durango", "Durango", null],
  ["estado-de-mexico", "Estado de México", "Remates_Bancarios_EstadoDeMexico.webp"],
  ["guanajuato", "Guanajuato", "Guanajuato.jpg"],
  ["guerrero", "Guerrero", null],
  ["hidalgo", "Hidalgo", "Ubicaciones-Hidalgo-RematesHipotecarios.png"],
  ["jalisco", "Jalisco", "Remates_Bancarios_Jalisco.webp"],
  ["michoacan", "Michoacán", "Michoacan.jpg"],
  ["morelos", "Morelos", null],
  ["nayarit", "Nayarit", "Nayarit.jpg"],
  ["nuevo-leon", "Nuevo León", null],
  ["oaxaca", "Oaxaca", null],
  ["puebla", "Puebla", null],
  ["queretaro", "Querétaro", "Remates_Bancarios_Queretaro.webp"],
  ["quintana-roo", "Quintana Roo", "Remates_Bancarios_Cancun_1.webp"],
  ["san-luis-potosi", "San Luis Potosí", "SAn luis potosi.webp"],
  ["sinaloa", "Sinaloa", "Remates_Bancarios_Sinaloa.webp"],
  ["sonora", "Sonora", "Remates_Bancarios_Sonora.webp"],
  ["tabasco", "Tabasco", null],
  ["tamaulipas", "Tamaulipas", null],
  ["tlaxcala", "Tlaxcala", null],
  ["veracruz", "Veracruz", "Remates_Bancarios_Veracruz_1.webp"],
  ["yucatan", "Yucatán", "Yucatan.jpg"],
  ["zacatecas", "Zacatecas", "Remates_Bancarios_Zacatecas.webp"],
];
const counts = Object.fromEntries(
  (
    await client.query(
      `select estado, count(*)::int c from properties where status='published' group by estado`
    )
  ).rows.map((r) => [r.estado, r.c])
);
for (const [i, [slug, name, file]] of STATES.entries()) {
  let image = null;
  if (file && (await toWebp(`imagenes/propiedades/${file}`, path.join(OUT_STATES, `${slug}.webp`), 900))) {
    image = `/img/estados/${slug}.webp`;
  }
  const contador = counts[slug] ?? 0;
  await client.query(
    `insert into estados (slug, name, active, contador, image, sort) values ($1,$2,$3,$4,$5,$6)
     on conflict (slug) do update set contador=excluded.contador, image=coalesce(excluded.image, estados.image), updated_at=now()`,
    [slug, name, contador > 0 || Boolean(image), contador, image, i]
  );
}
console.log("Estados sembrados: 32");

await client.end();
