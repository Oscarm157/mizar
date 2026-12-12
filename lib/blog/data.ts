import { eq, desc, ne, and, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { articles } from "@/lib/schema";

export type { ArticleStatus } from "@/lib/schema";
export type ArticleRow = typeof articles.$inferSelect;

function toSlugBase(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export async function uniqueSlug(base: string, ignoreId?: string): Promise<string> {
  const slug = toSlugBase(base) || "articulo";
  const existing = await db
    .select({ slug: articles.slug })
    .from(articles)
    .where(ignoreId ? and(ne(articles.id, ignoreId), sql`true`) : sql`true`);
  const taken = new Set(existing.map((r) => r.slug));
  if (!taken.has(slug)) return slug;
  let n = 1;
  while (taken.has(`${slug}-${n}`)) n++;
  return `${slug}-${n}`;
}

export async function getAllArticles(): Promise<ArticleRow[]> {
  return db.select().from(articles).orderBy(desc(articles.updatedAt));
}

export async function getArticleById(id: string): Promise<ArticleRow | null> {
  const rows = await db.select().from(articles).where(eq(articles.id, id));
  return rows[0] ?? null;
}

export async function getPublishedArticles(): Promise<ArticleRow[]> {
  return db
    .select()
    .from(articles)
    .where(eq(articles.status, "published"))
    .orderBy(desc(articles.publishedAt));
}

export async function getPublishedArticleBySlug(slug: string): Promise<ArticleRow | null> {
  const rows = await db
    .select()
    .from(articles)
    .where(and(eq(articles.slug, slug), eq(articles.status, "published")));
  return rows[0] ?? null;
}

export async function getDistinctCategories(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: articles.category })
    .from(articles)
    .where(sql`${articles.category} is not null and ${articles.category} != ''`);
  return rows.map((r) => r.category!).filter(Boolean).sort();
}

export async function createArticle(
  data: Omit<typeof articles.$inferInsert, "id" | "createdAt" | "updatedAt">
): Promise<ArticleRow> {
  const rows = await db.insert(articles).values(data).returning();
  return rows[0];
}

export async function updateArticle(
  id: string,
  data: Partial<Omit<typeof articles.$inferInsert, "id" | "createdAt">>
): Promise<ArticleRow | null> {
  const rows = await db
    .update(articles)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(articles.id, id))
    .returning();
  return rows[0] ?? null;
}

export async function deleteArticle(id: string): Promise<void> {
  await db.delete(articles).where(eq(articles.id, id));
}
