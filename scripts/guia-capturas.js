// Genera las capturas de la guía del CRM y la posición de cada número.
// Uso (con el sitio corriendo sobre una base con DATOS DE EJEMPLO, nunca producción):
//   GUIA_URL=http://localhost:3200 GUIA_LEAD=<id> GUIA_EXCEL=<archivo.xlsx> CRM_ADMIN_EMAIL=… CRM_ADMIN_PASSWORD=… node scripts/guia-capturas.js
const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const B = process.env.GUIA_URL || "http://localhost:3200";
const OUT = path.join(__dirname, "../public/img/guia");
const PANEL = { x: 232, y: 0, width: 1024, height: 680 };

const TEMAS = [
  ["tareas", "/admin/tareas", null, PANEL, (p) => [
    p.locator('h2:has-text("Hoy")'), [p.locator('main a:has-text("Andrea Salazar")').first(), p.getByText(/^Busca:/).first()],
    [p.locator('main a:has-text("Llamar")').first(), p.locator('main a:has-text("Enviar WhatsApp")').first()],
    p.locator('button:has-text("Hecha"):visible').first(), p.locator('a:has-text("Todo el equipo")')]],
  ["leads", "/admin/leads", null, PANEL, (p) => [
    [p.locator('main input[placeholder^="Buscar"]'), p.locator('main button:has-text("Filtros")')], [p.locator('main a:has-text("Todos")').first(), p.locator('main a:has-text("Perdido")').first()],
    p.locator('main a:has-text("Jorge Medina"):visible').first(), [p.locator('main :text("Origen"):visible').first(), p.locator('main table tbody tr:nth-child(4) td:nth-child(3)').first()], p.locator('button:has-text("Nuevo lead")')]],
  ["ficha", `/admin/leads/${process.env.GUIA_LEAD}`, null, { ...PANEL, height: 790 }, (p) => [
    [p.locator('main a:has-text("WhatsApp")').first(), p.locator('main a:has-text("Llamar")').first()],
    p.locator('main button:has-text("Ana López")').first(), p.locator('main button:has-text("Nuevo")').first(),
    [p.locator('main :text("Acción por realizar")').first(), p.locator('main button:text-is("Programar")')],
    p.locator('button:has-text("Registrar o anotar")')]],
  ["chats", "/admin/conversaciones", null, { ...PANEL, height: 780 }, (p) => [
    [p.locator('main a:has-text("Todas")').first(), p.locator('main a:has-text("Sin lead")').first()],
    [p.locator('main a:has-text("Jorge Medina"):visible').first(), p.locator('main a:has-text("Visitante sin datos"):visible').first()],
    p.locator(':text("Hola, ¿cuánto cuesta un lote")').last().locator('xpath=ancestor::*[contains(@class,"overflow-y-auto")][1]'),
    p.locator('main a:has-text("Ver el lead")')]],
  ["propiedades", "/admin/propiedades", null, { ...PANEL, height: 790 }, (p) => [
    p.locator('input[placeholder^="Buscar por nombre"]'), p.locator('article button:has-text("Editar")').first(),
    p.locator('article button[title*="TOP"]').first(), p.locator('article a[title="Ver en el sitio"]').first(),
    p.locator('button:has-text("Agregar propiedad"), a:has-text("Agregar propiedad")').first()]],
  ["nueva", "/admin/propiedades/nueva", null, { ...PANEL, height: 940 }, (p) => [
    [p.locator('nav button:has-text("Básicos")'), p.locator('nav button:has-text("Visibilidad")')], p.locator('input[placeholder^="Ej.: Lote"]'),
    [p.locator('button:has-text("Entregas inmediatas")').first(), p.locator('button:has-text("Lotes urbanizados")').first(), p.locator('button:has-text("Cesiones de derechos")').first()],
    p.locator(':text("Arrastra las fotos")').locator("xpath=.."),
    [p.locator('button:has-text("Guardar borrador")'), p.locator('button:has-text("Publicar")')]]],
  // GUIA_EXCEL: plantilla llena con tres propiedades de ejemplo, una de ellas con un dato por corregir.
  ["excel", "/admin/propiedades/importar", async (p) => {
    await p.locator('input[aria-label="Archivo de Excel"]').setInputFiles(process.env.GUIA_EXCEL);
    await p.waitForSelector("text=Revisa antes de guardar"); await p.waitForTimeout(900);
    await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(500);
  }, { ...PANEL, height: 1010 }, (p) => [
    p.locator('a:has-text("Descargar plantilla")'), p.locator('button:has-text("Cambiar archivo")'),
    [p.locator('button:has-text("Fotos sueltas")'), p.locator('button:has-text("Elegir carpeta")')],
    [p.locator('h2:has-text("Revisa antes")'), p.locator("ul.divide-y-2 li").last()],
    p.locator('button:has-text("Guardar ")').last()]],
  ["cotizador", "/admin/cotizador", null, PANEL, (p) => [
    p.locator('input[placeholder="Ej.: Juan Pérez"]'), [p.locator("select").nth(0), p.locator("select").nth(1)],
    [p.locator(':text("Enganche (%)")').first(), p.locator('[aria-label="Plazo en meses"]')],
    [p.locator(':text("Precio total")').first(), p.locator(':text("mensualidades sin intereses") + *').first(), p.locator(':text("Saldo a mensualidades") + *').first()],
    [p.locator('button:has-text("Copiar para WhatsApp")'), p.locator('button:has-text("Imprimir")').first()]]],
  ["dashboard", "/admin", null, { ...PANEL, height: 1010 }, (p) => [
    [p.locator('button:has-text("Este mes")'), p.locator("main select").last()],
    [p.locator(':text("Leads del periodo")').first(), p.locator(':text("De creación a cierre")').first()],
    [p.locator('h2:has-text("Tendencia")'), p.locator(':text("nuevos leads")').first().locator('xpath=../following::*[name()="svg"][1]')], [p.locator('h2:has-text("Embudo")'), p.locator(':text("Perdidos en el periodo")').first(), p.locator('h2:has-text("Embudo")').locator("xpath=..")]]],
  ["reparto", "/admin/leads/configuracion", async (p) => {
    await p.click('button[aria-label="Regla: reparto de leads"]');
    await p.click('label:has-text("Ana López")'); await p.waitForTimeout(500);
  }, { ...PANEL, height: 1210 }, (p) => [
    p.locator('button[aria-label="Regla: reparto de leads"]'),
    [p.locator('label:has-text("A una sola persona")').first(), p.locator('label:has-text("Luis Torres")')], p.locator('button:has-text("Agregar regla por zona")'),
    p.locator('li:has(button[aria-label="Regla: tarea de primer contacto"])'), p.locator('button:has-text("Guardar cambios")')]],
  ["usuarios", "/admin/usuarios", async (p) => { await p.click('button:has-text("Agregar usuario")'); await p.waitForTimeout(500); }, { x: 232, y: 0, width: 1024, height: 800 }, (p) => [
    [p.locator('input[placeholder="Ej.: Ana López"]'), p.locator('input[placeholder*="nombre@"]')], p.locator('input[placeholder*="664"]'),
    [p.locator('label:has-text("Asesor de ventas"), button:has-text("Asesor de ventas")').first(), p.locator('label:has-text("Solo"), label:has-text("Lector"), button:has-text("Lector")').last()],
    p.locator('button:has-text("Crear usuario e invitar")')]],
  ["sitio", "/admin", async (p) => {
    await p.click('aside button:has-text("Más opciones")');
    const bt = p.locator('button:has-text("Editar sitio"):visible').first();
    botonMenu = await bt.boundingBox();
    await p.screenshot({ path: MENU, clip: { x: 0, y: 0, width: 232, height: 800 } });
    await bt.click(); await p.waitForTimeout(3000);
    await p.locator("#main h2 span.outline-dashed, h2 span.outline-dashed").nth(1).evaluate(() => window.scrollTo({ top: document.querySelector('#calculadora').getBoundingClientRect().top + scrollY - 40, behavior: "instant" }));
    await p.waitForTimeout(1500);
  }, { x: 0, y: 0, width: 1256, height: 800, menu: true }, (p) => [
    "menu", p.locator('#calculadora h2 span.outline-dashed').nth(1), p.locator('#calculadora button:has-text("Cambiar foto")'), p.locator('button:has-text("Finalizar")')]],
];

const MENU = path.join(OUT, "menu.png");
let botonMenu = null;
/** Recuadro del botón "Editar sitio" dentro del menú pegado a la izquierda. */
function cajaMenu(W, H) {
  const r = (n, t) => Math.round((n / t) * 10000) / 100;
  return { x: r(botonMenu.x - 2, W), y: r(botonMenu.y - 2, H), w: r(botonMenu.width + 4, W), h: r(botonMenu.height + 4, H) };
}
/** Color de fondo de la pantalla, para que el margen agregado no se note. */
async function fondo(p, clip) {
  const rgb = await p.evaluate((x) => {
    let e = document.elementFromPoint(x + 3, 3);
    while (e && /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(e).backgroundColor)) e = e.parentElement;
    return e ? getComputedStyle(e).backgroundColor : "rgb(255,255,255)";
  }, clip.x);
  const cv = await p.evaluate((c) => {
    const k = document.createElement("canvas").getContext("2d");
    k.fillStyle = c; k.fillRect(0, 0, 1, 1);
    return [...k.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, rgb);
  return "0x" + cv.map((n) => n.toString(16).padStart(2, "0")).join("");
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1256, height: 1010 }, deviceScaleFactor: 2, timezoneId: "America/Tijuana" });
  await ctx.addInitScript(() => localStorage.setItem("mizar_consent", "all"));
  ctx.setDefaultTimeout(8000);
  const p = await ctx.newPage();
  await p.goto(B + "/admin/login", { waitUntil: "domcontentloaded" });
  await p.fill('input[name="email"]', process.env.CRM_ADMIN_EMAIL);
  await p.fill('input[name="password"]', process.env.CRM_ADMIN_PASSWORD);
  await Promise.all([p.waitForURL((u) => !u.pathname.endsWith("/login")), p.click('button[type="submit"]')]);
  const archivo = path.join(__dirname, "../lib/guia-marcas.json");
  // GUIA_TEMAS=leads,ficha regenera solo esos temas.
  const solo = (process.env.GUIA_TEMAS || "").split(",").filter(Boolean);
  const marcas = fs.existsSync(archivo) ? JSON.parse(fs.readFileSync(archivo, "utf8")) : {};
  for (const [id, url, antes, clip, sel] of TEMAS) {
    if (solo.length && !solo.includes(id)) continue;
    await p.setViewportSize({ width: 1256, height: clip.height });
    await p.goto(B + url, { waitUntil: "domcontentloaded" });
    await p.waitForTimeout(1500);
    if (antes) await antes(p);
    // Margen (o, en "sitio", el menú del CRM) a la izquierda, donde caen los números.
    const izq = clip.menu ? 256 : 40;
    const W = clip.width + izq;
    const pasos = [];
    for (const [i, s] of sel(p).entries()) {
      if (s === "menu") { pasos.push(cajaMenu(W, clip.height)); continue; }
      const cajas = [];
      for (const l of [s].flat()) {
        const c = await l.boundingBox().catch(() => null);
        if (c) cajas.push(c); else console.log("FALTA", id, i + 1);
      }
      if (!cajas.length) { pasos.push(null); continue; }
      const m = 6;
      const x = Math.max(clip.x, Math.min(...cajas.map((c) => c.x)) - m), y = Math.max(0, Math.min(...cajas.map((c) => c.y)) - m);
      const x2 = Math.min(clip.x + clip.width, Math.max(...cajas.map((c) => c.x + c.width)) + m), y2 = Math.min(clip.height, Math.max(...cajas.map((c) => c.y + c.height)) + m);
      const r = (n, t) => Math.round((n / t) * 10000) / 100;
      pasos.push({ x: r(x - clip.x + izq, W), y: r(y, clip.height), w: r(x2 - x, W), h: r(y2 - y, clip.height) });
    }
    const png = path.join(OUT, `${id}.png`);
    await p.screenshot({ path: png, clip });
    const filtro = clip.menu
      ? ["-i", MENU, "-filter_complex", "[1:v]pad=512:ih:0:0:white[m];[m][0:v]hstack,scale=1720:-2"]
      : ["-vf", `pad=iw+80:ih:80:0:${await fondo(p, clip)},scale=1600:-2`];
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", png, ...filtro, "-quality", "82", png.replace(".png", ".webp")]);
    fs.unlinkSync(png);
    marcas[id] = { ancho: W, alto: clip.height, marcas: pasos };
  }
  fs.writeFileSync(archivo, JSON.stringify(marcas, null, 1) + "\n");
  fs.rmSync(MENU, { force: true });
  await b.close();
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
