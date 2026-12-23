"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { put } from "@vercel/blob";
import { requireAdmin } from "@/lib/crm-session";
import {
  createProperty,
  updateProperty,
  deleteProperty,
  setDestacado,
  saveEstado,
  type Estado,
  type PropertyDraft,
} from "@/lib/properties";
import { CATEGORIAS, type Property } from "@/components/propiedades/data";
import { isStateSlug } from "@/lib/mexicoStates";

function toDraft(p: Property): PropertyDraft {
  const { id: _id, advisor: _a, ...rest } = p;
  void _id;
  void _a;
  return { ...rest, advisorId: p.advisorId || null } as PropertyDraft;
}

// Refresca el panel y todas las superficies públicas que muestran el catálogo
// (home, pestañas, estados, fichas) y la base de conocimiento del chatbot.
function revalidateAll(slug?: string) {
  revalidatePath("/admin/propiedades");
  revalidatePath("/admin");
  revalidatePath("/", "layout");
  for (const c of CATEGORIAS) revalidatePath(c.href);
  revalidatePath("/top");
  revalidatePath("/propiedades");
  revalidatePath("/estados", "layout");
  if (slug) revalidatePath(`/propiedades/${slug}`);
  revalidateTag("catalogo", { expire: 0 });
}

export async function createPropertyAction(property: Property): Promise<Property> {
  await requireAdmin();
  const created = await createProperty(toDraft(property));
  revalidateAll(created.slug);
  return created;
}

export async function updatePropertyAction(
  id: string,
  property: Property
): Promise<Property> {
  await requireAdmin();
  const updated = await updateProperty(id, toDraft(property));
  if (!updated) throw new Error(`No se encontró la propiedad ${id}`);
  revalidateAll(updated.slug);
  return updated;
}

export async function deletePropertyAction(id: string, slug?: string): Promise<void> {
  await requireAdmin();
  await deleteProperty(id);
  revalidateAll(slug);
}

export async function setDestacadoAction(id: string, value: boolean): Promise<void> {
  await requireAdmin();
  await setDestacado(id, value);
  revalidateAll();
}

export async function uploadPropertyPhoto(
  formData: FormData
): Promise<{ url: string; pathname: string }> {
  await requireAdmin();

  const file = formData.get("file");
  if (!(file instanceof File)) throw new Error("No se recibió ningún archivo.");
  if (!file.type.startsWith("image/")) throw new Error("Solo se permiten imágenes.");
  if (file.size > 4.4 * 1024 * 1024) throw new Error("La imagen supera 4.5MB.");

  // Sin token configurado avisamos al uploader para que conserve el preview local.
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("blob-token-missing");

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await put(`propiedades/${safeName}`, file, {
    access: "public",
    addRandomSuffix: true,
    token,
  });

  return { url: blob.url, pathname: blob.pathname };
}

export async function saveEstadoAction(e: Estado): Promise<void> {
  await requireAdmin();
  if (!isStateSlug(e.slug)) throw new Error("Estado inválido");
  await saveEstado({
    ...e,
    contador: Math.max(0, Math.min(99999, Math.round(Number(e.contador) || 0))),
    intro: e.intro?.slice(0, 600),
  });
  revalidateAll();
}

export async function uploadEstadoPhoto(formData: FormData) {
  return uploadPropertyPhoto(formData);
}

// Importación desde Excel: cada propiedad se guarda por separado para poder
// mostrar el avance; las páginas se refrescan una sola vez al terminar.
export async function importPropertyAction(property: Property): Promise<{ id: string }> {
  await requireAdmin();
  const { id } = await createProperty(toDraft(property));
  return { id };
}

export async function finishImportAction(): Promise<void> {
  await requireAdmin();
  revalidateAll();
}
