import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/crm-session";
import { canManageBlog } from "@/lib/crm-permissions";
import { getArticleById, getDistinctCategories } from "@/lib/blog/data";
import {
  updateArticleAction,
  publishArticleAction,
  unpublishArticleAction,
  deleteArticleAction,
} from "@/app/admin/blog-actions";
import { ArticleEditor } from "@/components/crm/blog/ArticleEditor";
import { DeleteArticleButton } from "@/components/crm/blog/DeleteArticleButton";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Editar artículo · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const me = await requireUser();
  if (!canManageBlog(me.role)) redirect("/admin");

  const { id } = await params;
  const [article, categories] = await Promise.all([
    getArticleById(id),
    getDistinctCategories(),
  ]);

  if (!article) notFound();

  const save = updateArticleAction.bind(null, id);
  const publish = publishArticleAction.bind(null, id);
  const unpublish = unpublishArticleAction.bind(null, id);
  const remove = deleteArticleAction.bind(null, id);

  const isPublished = article.status === "published";

  return (
    <main className="container-v py-8 sm:py-10">
      <Link
        href="/admin/blog"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink/70 transition-colors hover:text-navy"
      >
        <span aria-hidden>&larr;</span> Blog
      </Link>

      {/* Header con estado + acciones */}
      <div className="mb-6 flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-brand">
            Contenido / Blog
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-navy line-clamp-2 sm:text-3xl">
            {article.title || "Artículo sin título"}
          </h1>
          <div className="mt-2.5">
            <span
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${
                isPublished
                  ? "border-brand/30 bg-brand-light text-brand"
                  : "border-line bg-surface text-ink/70"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${isPublished ? "bg-brand" : "bg-ink/30"}`}
              />
              {isPublished ? "Publicado" : "Borrador"}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 flex-wrap">
          {isPublished && (
            <Link
              href={`/blog/${article.slug}`}
              target="_blank"
              className="btn-ghost btn-sm"
            >
              Ver publicado <span aria-hidden>↗</span>
            </Link>
          )}
          <form action={isPublished ? unpublish : publish}>
            <button className="btn-secondary btn-sm">
              {isPublished ? "Despublicar" : "Publicar"}
            </button>
          </form>
          <DeleteArticleButton action={remove} />
        </div>
      </div>

      <ArticleEditor action={save} article={article} categories={categories} />
    </main>
  );
}
