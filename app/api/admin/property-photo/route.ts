import { put } from "@vercel/blob";
import { getCurrentUser } from "@/lib/crm-session";

export const runtime = "nodejs";

// Subida de fotos de propiedades por el servidor (sin el límite de 1MB de los
// Server Actions). Solo admin; tope ~4.5MB (límite de plataforma).
const MAX_FILE_BYTES = 4.4 * 1024 * 1024;

/** Entrega una foto guardada desde el mismo sitio, para poder ponerle el logo en el navegador. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return new Response(null, { status: 401 });
  const url = new URL(request.url).searchParams.get("url") ?? "";
  if (!/^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/propiedades\/[\w./-]+$/.test(url)) return new Response(null, { status: 400 });
  const r = await fetch(url, { redirect: "error", cache: "no-store" });
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || !tipo.startsWith("image/")) return new Response(null, { status: 404 });
  return new Response(r.body, { headers: { "Content-Type": tipo, "Cache-Control": "private, max-age=3600" } });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "no-file" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return Response.json({ error: "type" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json({ error: "too-large" }, { status: 413 });
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return Response.json({ error: "blob-token-missing" }, { status: 500 });

  // Versión con logo: se guarda junto a la limpia (ver lib/marca-foto.ts).
  const sello = String(form.get("sello") ?? "");
  if (sello) {
    const nombre = /\/propiedades\/([\w.-]+)$/.exec(String(form.get("original") ?? ""))?.[1];
    if (!/^(ad|ai|bd|bi|centro)(-icono)?$/.test(sello) || !nombre) return Response.json({ error: "logo" }, { status: 400 });
    const blob = await put(`propiedades/logo-${sello}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}/${nombre}`, file, { access: "public", token });
    return Response.json({ url: blob.url, pathname: blob.pathname });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await put(`propiedades/${safeName}`, file, {
    access: "public",
    addRandomSuffix: true,
    token,
  });
  return Response.json({ url: blob.url, pathname: blob.pathname });
}
