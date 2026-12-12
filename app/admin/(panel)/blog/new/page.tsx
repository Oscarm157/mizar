import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/crm-session";
import { canManageBlog } from "@/lib/crm-permissions";
import { getDistinctCategories } from "@/lib/blog/data";
import { ArticleComposer } from "@/components/crm/blog/ArticleComposer";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

// Redactar con IA tarda entre 20 y 60 s. Sin esto la función se corta antes de
// terminar y el borrador nunca llega. Aplica a las server actions de la página.
export const maxDuration = 120;

export const metadata = {
  title: "Nuevo artículo · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function NewArticlePage() {
  const me = await requireUser();
  if (!canManageBlog(me.role)) redirect("/admin");

  const categories = await getDistinctCategories();

  return (
    <main className="container-v py-10 sm:py-14">
      <Link
        href="/admin/blog"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-ink/70 transition-colors hover:text-navy"
      >
        <span aria-hidden>&larr;</span> Blog
      </Link>

      <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-brand">
        Contenido / Blog
      </p>
      <h1 className="mt-2 mb-2 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
        Nuevo artículo desde fuente
      </h1>
      <p className="mb-8 text-[13.5px] text-ink/70">
        Pega una URL o texto. La IA aplica el criterio editorial de Mizar; la revisión y la publicación son tuyas.
      </p>

      <Suspense>
        <ArticleComposer categories={categories} />
      </Suspense>
    </main>
  );
}
