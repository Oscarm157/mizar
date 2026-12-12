"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { put } from "@vercel/blob";
import { db } from "./db";
import { siteContent } from "./schema";
import { requireAdmin } from "./crm-session";
import { SITE_CONTENT_TAG } from "./content";

// Texto plano: sin saltos de línea de control ni etiquetas. Nunca se renderiza
// con dangerouslySetInnerHTML, pero igual se limpia al guardar.
function sanitizeText(v: string): string {
  return v.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, 2000);
}

export async function saveContent(
  key: string,
  value: string,
  type: "text" | "image" = "text"
): Promise<void> {
  const me = await requireAdmin();
  const clean = type === "image" ? value.trim().slice(0, 1000) : sanitizeText(value);
  await db
    .insert(siteContent)
    .values({ key, value: clean, type, updatedBy: me.id })
    .onConflictDoUpdate({
      target: siteContent.key,
      set: { value: clean, type, updatedBy: me.id, updatedAt: new Date() },
    });
  // expire:0 = invalidación inmediata para que el admin vea su cambio al refrescar.
  revalidateTag(SITE_CONTENT_TAG, { expire: 0 });
  // El tag solo tira el cache de datos; el HTML del home vive aparte (ISR).
  revalidatePath("/");
}

export async function uploadContentImage(
  formData: FormData
): Promise<{ url: string }> {
  await requireAdmin();
  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("No se recibió ningún archivo.");
  if (!file.type.startsWith("image/")) throw new Error("Solo se permiten imágenes.");
  if (file.size > 5 * 1024 * 1024) throw new Error("La imagen supera 5MB.");
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("blob-token-missing");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await put(`site/${safeName}`, file, {
    access: "public",
    addRandomSuffix: true,
    token,
  });
  return { url: blob.url };
}
