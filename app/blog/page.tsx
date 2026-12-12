import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import BlogContent from "@/components/blog/BlogContent";
import { getPublishedArticles } from "@/lib/blog/data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog",
  description:
    "Guías y análisis para invertir en terrenos y propiedades en México.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog · Mizar",
    description:
      "Guías y análisis para invertir en terrenos y propiedades en México.",
  },
};

export default async function Blog() {
  const articles = await getPublishedArticles();

  return (
    <>
      <Navbar />
      <main className="bg-white pt-16 lg:pt-[4.5rem]">
        <BlogContent articles={articles} />
      </main>
      <Footer />
    </>
  );
}
