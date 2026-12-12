import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { leadFiles } from "@/lib/schema";
import { requireLeadAccess } from "@/lib/crm-session";

// Sirve los adjuntos de leads solo a usuarios con acceso al lead. El blob es
// público (store público) pero su URL no se expone: se hace fetch desde el
// servidor tras validar el acceso, y la URL lleva sufijo aleatorio.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string; fileId: string }> }
) {
  const { id, fileId } = await params;
  await requireLeadAccess(id);

  const rows = await db
    .select()
    .from(leadFiles)
    .where(and(eq(leadFiles.id, fileId), eq(leadFiles.leadId, id)));
  const f = rows[0];
  if (!f) return NextResponse.json({ error: "not-found" }, { status: 404 });

  const blobRes = await fetch(f.url);
  if (!blobRes.ok || !blobRes.body) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }

  return new Response(blobRes.body, {
    headers: {
      "Content-Type": f.contentType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${encodeURIComponent(f.name)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
