import { put } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { leads, leadFiles, leadEvents } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { canEditLead, isReadOnly } from "@/lib/crm-permissions";

export const runtime = "nodejs";

// Tope de plataforma de Vercel para el body de una función (~4.5MB). Subir por el
// servidor mantiene los blobs privados y esquiva el límite de 1MB de los Server Actions.
const MAX_FILE_BYTES = 4.4 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || isReadOnly(user.role)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const form = await request.formData();
  const leadId = String(form.get("leadId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return Response.json({ error: "no-file" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return Response.json({ error: "too-large" }, { status: 413 });
  }

  const rows = await db
    .select({ assignedTo: leads.assignedTo })
    .from(leads)
    .where(eq(leads.id, leadId));
  const lead = rows[0];
  if (!lead || !canEditLead(user, lead)) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) return Response.json({ error: "blob-token-missing" }, { status: 500 });

  // El store de Blob es público; el archivo se protege sirviéndose por la ruta
  // /admin/leads/[id]/files/[fileId] (con auth) y su URL lleva sufijo aleatorio.
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const blob = await put(`leads/${leadId}/${safeName}`, file, {
    access: "public",
    addRandomSuffix: true,
    token,
  });
  await db.insert(leadFiles).values({
    leadId,
    name: file.name,
    url: blob.url,
    pathname: blob.pathname,
    contentType: file.type || null,
    size: file.size,
  });
  try {
    await db.insert(leadEvents).values({
      leadId,
      userId: user.id,
      kind: "file",
      detail: `Archivo subido: ${file.name}`,
    });
  } catch {
    /* el log no debe tumbar la subida */
  }
  revalidatePath(`/admin/leads/${leadId}`);
  return Response.json({ ok: true });
}
