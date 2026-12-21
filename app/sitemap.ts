import { BLOG_ENABLED } from "@/lib/features";
import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";
import { getActiveEstados, getPropertySlugs } from "@/lib/properties";
import { CATEGORIAS } from "@/components/propiedades/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority = 0.7, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
    url: `${SITE.url}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  });

  const [slugs, estados] = await Promise.all([getPropertySlugs(), getActiveEstados()]);

  return [
    page("", 1),
    page("/top", 0.8, "daily"),
    ...CATEGORIAS.map((c) => page(c.href, c.value === "cesion" ? 0.6 : 0.9, "daily")),
    page("/propiedades", 0.8, "daily"),
    page("/estados", 0.7),
    page("/calculadora", 0.7, "monthly"),
    ...estados.map((e) => page(`/estados/${e.slug}`, 0.6)),
    ...(BLOG_ENABLED ? [page("/blog", 0.5)] : []),
    page("/contacto", 0.6, "monthly"),
    ...slugs.map((s) => page(`/propiedades/${s}`, 0.8)),
  ];
}
