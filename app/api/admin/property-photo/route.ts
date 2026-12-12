import { put } from "@vercel/blob";
import { getCurrentUser } from "@/lib/crm-session";

export const runtime = "nodejs";

// Subida de fotos de propiedades por el servidor (sin el límite de 1MB de los
// Server Actions). Solo admin; tope ~4.5MB (límite de plataforma).
const MAX_FILE_BYTES = 4.4 * 1024 * 1024;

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

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await put(`propiedades/${safeName}`, file, {
    access: "public",
    addRandomSuffix: true,
    token,
  });
  return Response.json({ url: blob.url, pathname: blob.pathname });
}
