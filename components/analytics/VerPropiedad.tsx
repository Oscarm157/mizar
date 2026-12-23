"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

/** Avisa a Google, Meta y TikTok qué propiedad se está viendo (audiencias y campañas por inmueble). */
export default function VerPropiedad({
  slug,
  titulo,
  categoria,
  precio,
  moneda,
}: {
  slug: string;
  titulo: string;
  categoria: string;
  precio?: number | null;
  moneda?: string | null;
}) {
  useEffect(() => {
    trackEvent("view_item", {
      content_ids: [slug],
      content_name: titulo,
      content_category: categoria,
      content_type: "product",
      ...(precio ? { value: precio, currency: moneda ?? "MXN" } : {}),
      items: [{ item_id: slug, item_name: titulo, item_category: categoria }],
    });
  }, [slug, titulo, categoria, precio, moneda]);
  return null;
}
