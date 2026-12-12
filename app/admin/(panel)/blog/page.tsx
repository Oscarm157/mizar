import { getAllArticles } from "@/lib/blog/data";
import { BlogIndex } from "@/components/crm/blog/BlogIndex";
import { PageHeader } from "@/components/crm/PageShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminBlogPage() {
  const articles = await getAllArticles();

  return (
    <main className="container-v py-10 sm:py-14">
      <PageHeader eyebrow="Contenido" title="Blog" />
      <BlogIndex articles={articles} />
    </main>
  );
}
