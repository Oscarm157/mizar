import { eq } from "drizzle-orm";
import { db } from "./db";
import { siteContent } from "./schema";
import { normalizarPdf, PDF_ORIGINAL, type PdfConfig } from "./cotizacion-pdf";

// Prefijo "crm.": lib/content.ts no lo expone como contenido público.
const KEY = "crm.cotizacion-pdf";

export async function getPdfConfig(): Promise<PdfConfig> {
  try {
    const [row] = await db.select({ value: siteContent.value }).from(siteContent).where(eq(siteContent.key, KEY));
    return normalizarPdf(row ? JSON.parse(row.value) : null);
  } catch {
    return PDF_ORIGINAL;
  }
}

export async function savePdfConfig(cfg: PdfConfig, userId: string) {
  const value = JSON.stringify(cfg);
  await db
    .insert(siteContent)
    .values({ key: KEY, value, type: "text", updatedBy: userId })
    .onConflictDoUpdate({ target: siteContent.key, set: { value, updatedBy: userId, updatedAt: new Date() } });
}
