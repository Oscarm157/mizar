import { reducirFoto } from "./reducir-foto";

export type Posicion = "ad" | "ai" | "bd" | "bi" | "centro";
/** Qué logo lleva la foto y dónde: el logotipo completo o solo el icono. "" = sin logo. */
export type Sello = Posicion | `${Posicion}-icono` | "";
export const POSICIONES: { value: Posicion; label: string }[] = [
  { value: "ai", label: "Arriba izquierda" },
  { value: "ad", label: "Arriba derecha" },
  { value: "bi", label: "Abajo izquierda" },
  { value: "bd", label: "Abajo derecha" },
  { value: "centro", label: "Marca de agua" },
];

/** "Logotipo, arriba derecha"; vacío si no lleva. */
export function nombreSello(s: Sello): string {
  if (!s) return "";
  const pos = POSICIONES.find((x) => s.startsWith(x.value))!.label.toLowerCase();
  return `${s.endsWith("-icono") ? "Icono" : "Logotipo"}, ${pos}`;
}

const API = "/api/admin/property-photo";

// La foto con logo se guarda en propiedades/logo-<posición>[-icono]-<id>/<nombre de la foto limpia>.
// Así, con su sola dirección se sabe qué logo lleva y dónde está la original.
const CON_LOGO = /^(https:\/\/[^/]+\/propiedades\/)logo-((?:ad|ai|bd|bi|centro)(?:-icono)?)-[a-z0-9]+\/([\w.-]+)$/;
const LIMPIA = /^https:\/\/[^/]+\/propiedades\/[\w.-]+$/;

export const selloDe = (src: string): Sello => (CON_LOGO.exec(src)?.[2] as Sello) ?? "";
export const fotoLimpia = (src: string): string => {
  const m = CON_LOGO.exec(src);
  return m ? m[1] + m[3] : src;
};

async function subir(file: File, logo?: { original: string; sello: Sello }): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  if (logo) {
    fd.append("original", logo.original);
    fd.append("sello", logo.sello);
  }
  const res = await fetch(API, { method: "POST", body: fd });
  if (!res.ok) throw new Error("upload");
  return ((await res.json()) as { url: string }).url;
}

/** Sube la foto limpia y, si lleva logo, también la versión con logo, que es la que se publica. */
export async function subirFotoPropiedad(file: File, sello: Sello): Promise<string> {
  const limpia = await reducirFoto(file);
  const original = await subir(limpia);
  if (!sello) return original;
  const u = URL.createObjectURL(limpia);
  try {
    return await subir(await ponerLogo(u, sello), { original, sello });
  } finally {
    URL.revokeObjectURL(u);
  }
}

/** Mueve, agrega o quita el logo de una foto ya guardada, siempre a partir de la limpia. */
export async function cambiarLogo(src: string, sello: Sello): Promise<string> {
  let original = fotoLimpia(src);
  if (!sello) return original;
  if (!LIMPIA.test(original)) original = await subir(await ponerLogo(original, ""));
  return subir(await ponerLogo(`${API}?url=${encodeURIComponent(original)}`, sello), { original, sello });
}

async function ponerLogo(src: string, sello: Sello): Promise<File> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const cv = document.createElement("canvas");
  cv.width = img.naturalWidth;
  cv.height = img.naturalHeight;
  const ctx = cv.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  if (sello) await dibujarLogo(ctx, sello);
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/jpeg", 0.88));
  if (!blob) throw new Error("canvas");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

// Medidas del logo (components/Logo.tsx) en una caja de 36 de alto.
const ALTO = 36;
const TEXTO_X = 44;

async function dibujarLogo(ctx: CanvasRenderingContext2D, sello: Sello) {
  const { width: W, height: H } = ctx.canvas;
  // Solo la primera: las de respaldo pueden no existir en el equipo y harían fallar la carga.
  const familia = getComputedStyle(document.body).fontFamily.split(",")[0];
  const fuerte = `700 27.2px ${familia}`;
  const ligera = `500 12.5px ${familia}`;
  await Promise.all([document.fonts.load(fuerte, "mizar"), document.fonts.load(ligera, "Credit")]);

  ctx.save();
  ctx.font = fuerte;
  const letras = [..."mizar"].map((l) => ({ l, w: ctx.measureText(l).width - 1.1 }));
  const icono = sello.endsWith("-icono");
  const ancho = icono ? ALTO : TEXTO_X + letras.reduce((s, x) => s + x.w, 0);

  // Se mide contra el lado corto para que se vea igual en fotos horizontales y verticales.
  const lado = Math.min(W, H);
  const centro = sello.startsWith("centro");
  const k = (lado * (icono ? (centro ? 0.42 : 0.12) : centro ? 0.62 : 0.25)) / ancho;
  const w = ancho * k;
  const h = ALTO * k;
  const margen = lado * 0.05;
  const x = centro ? (W - w) / 2 : sello[1] === "d" ? W - w - margen : margen;
  const y = centro ? (H - h) / 2 : sello[0] === "a" ? margen : H - h - margen;

  // El color que mejor se distingue: azul sobre cielos y fondos claros, blanco sobre lo demás.
  const px = ctx.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data;
  let luz = 0;
  for (let i = 0; i < px.length; i += 4) luz += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
  const claro = luz / (px.length / 4) > 138;

  // Se dibuja aparte para que la transparencia y la sombra se apliquen al logo completo.
  const capa = document.createElement("canvas");
  capa.width = Math.ceil(w);
  capa.height = Math.ceil(h);
  const c = capa.getContext("2d")!;
  c.scale(k, k);
  c.fillStyle = claro ? "#011F5B" : "#fff";
  c.save();
  c.translate(ALTO / 2, ALTO / 2);
  c.scale(ALTO / 200, ALTO / 200);
  for (let g = 0; g < 8; g++) {
    const d = g % 2 === 1;
    c.fillRect(-9, d ? -58 : -60, 18, 18);
    c.fillRect(-9, d ? -89 : -93, 18, 18);
    c.rotate(Math.PI / 4);
  }
  c.fill(new Path2D("M-11-27h22l16 16v22l-16 16h-22l-16-16v-22zM0-10a10 10 0 1 0 0.01 0z"), "evenodd");
  c.restore();
  if (!icono) {
    c.font = fuerte;
    let tx = TEXTO_X;
    for (const { l, w: lw } of letras) {
      c.fillText(l, tx, 21.5);
      tx += lw;
    }
    c.font = ligera;
    c.fillText("Credit", TEXTO_X + 0.5, 33);
  }

  ctx.globalAlpha = centro ? 0.5 : 1;
  ctx.shadowColor = claro ? "rgba(255,255,255,.5)" : "rgba(0,16,43,.5)";
  ctx.shadowBlur = k * 4.3;
  ctx.drawImage(capa, x, y);
  ctx.restore();
}
