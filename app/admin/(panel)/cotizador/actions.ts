"use server";

import { requireAdmin } from "@/lib/crm-session";
import { normalizarPdf, type PdfConfig } from "@/lib/cotizacion-pdf";
import { savePdfConfig } from "@/lib/cotizacion-pdf-db";

/** Guarda el diseño con el que abre el cotizador para todo el equipo. */
export async function guardarPdfPredeterminado(cfg: PdfConfig): Promise<PdfConfig> {
  const me = await requireAdmin();
  const limpio = normalizarPdf(cfg);
  await savePdfConfig(limpio, me.id);
  return limpio;
}
