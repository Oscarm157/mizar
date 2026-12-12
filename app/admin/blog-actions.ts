"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import { requireUser } from "@/lib/crm-session";
import { canManageBlog } from "@/lib/crm-permissions";
import {
  createArticle as dbCreate,
  updateArticle as dbUpdate,
  deleteArticle as dbDelete,
  uniqueSlug,
} from "@/lib/blog/data";
import { draftFromSource } from "@/lib/blog/draft";

async function guardBlog() {
  const me = await requireUser();
  if (!canManageBlog(me.role)) throw new Error("Acceso denegado");
  return me;
}

const g = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

// Crea desde el composer de IA: recibe source ya extraído en el cliente.
export async function draftArticleAction(formData: FormData) {
  await guardBlog();
  const source = g(formData, "source");
  if (!source) redirect("/admin/blog/new?error=empty");
  const category = g(formData, "category") || undefined;
  const guidance = g(formData, "guidance") || undefined;
  const coverUrl = g(formData, "coverUrl") || null;
  const coverPathname = g(formData, "coverPathname") || null;

  let d;
  try {
    d = await draftFromSource({ source, category, guidance });
  } catch (err) {
    // Sin esto el fallo real (timeout, API key, cuota) queda invisible en los
    // logs y solo se ve un mensaje genérico en pantalla.
    console.error("[blog/draft] falló la redacción:", {
      message: err instanceof Error ? err.message : String(err),
      sourceLength: source.length,
      category,
    });
    redirect("/admin/blog/new?error=draft");
  }

  const slug = await uniqueSlug(d.slug || d.title);
  const rows = await dbCreate({
    slug,
    status: "draft",
    title: d.title,
    excerpt: d.excerpt || null,
    body: d.body || null,
    category: category ?? null,
    coverUrl,
    coverPathname,
    author: null,
    readMin: null,
    featured: false,
    publishedAt: null,
  });
  revalidatePath("/admin/blog");
  redirect(`/admin/blog/${rows.id}`);
}

// Guarda cambios desde el editor.
export async function updateArticleAction(id: string, formData: FormData) {
  await guardBlog();
  const title = g(formData, "title");
  const slug = await uniqueSlug(g(formData, "slug") || title, id);
  await dbUpdate(id, {
    slug,
    title,
    excerpt: g(formData, "excerpt") || null,
    body: g(formData, "body") || null,
    category: g(formData, "category") || null,
    author: g(formData, "author") || null,
    readMin: formData.get("readMin") ? Number(formData.get("readMin")) : null,
    featured: formData.get("featured") === "on",
    coverUrl: g(formData, "coverUrl") || null,
    coverPathname: g(formData, "coverPathname") || null,
  });
  revalidatePath("/admin/blog");
  revalidatePath(`/admin/blog/${id}`);
  revalidatePath("/blog");
}

export async function publishArticleAction(id: string) {
  await guardBlog();
  await dbUpdate(id, { status: "published", publishedAt: new Date() });
  revalidatePath("/admin/blog");
  revalidatePath(`/admin/blog/${id}`);
  revalidatePath("/blog");
}

export async function unpublishArticleAction(id: string) {
  await guardBlog();
  await dbUpdate(id, { status: "draft", publishedAt: null });
  revalidatePath("/admin/blog");
  revalidatePath(`/admin/blog/${id}`);
  revalidatePath("/blog");
}

export async function deleteArticleAction(id: string) {
  await guardBlog();
  await dbDelete(id);
  revalidatePath("/admin/blog");
  redirect("/admin/blog");
}

export async function uploadBlogCoverAction(
  formData: FormData
): Promise<{ url: string; pathname: string }> {
  await guardBlog();
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    throw new Error(
      "No se pudo subir la imagen: falta configuración del almacenamiento. Avisa al equipo técnico."
    );
  }
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) {
    throw new Error("El archivo está vacío, intenta con otra imagen.");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error(
      "La imagen pesa más de 8 MB. Sube una foto más ligera (recomendado: menos de 3 MB)."
    );
  }
  const safeName = file.name.replace(/[^a-z0-9._-]/gi, "_");
  const blob = await put(`blog/${Date.now()}_${safeName}`, file, {
    access: "public",
    token,
  });
  return { url: blob.url, pathname: blob.pathname };
}
