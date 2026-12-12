import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, ArrowRight, ArrowUpRight } from "lucide-react";
import { renderMarkdown } from "@/lib/markdown";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import Reveal from "@/components/Reveal";
import { getPublishedArticleBySlug, getPublishedArticles } from "@/lib/blog/data";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticleBySlug(slug);
  if (!article) return { title: "Artículo" };

  const title = `${article.title} · Mizar`;
  return {
    title: { absolute: title },
    description: article.excerpt ?? undefined,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title,
      description: article.excerpt ?? undefined,
      ...(article.coverUrl ? { images: [{ url: article.coverUrl }] } : {}),
    },
  };
}

function formatDate(d: Date | string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default async function ArticuloDetalle({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [article, allPublished] = await Promise.all([
    getPublishedArticleBySlug(slug),
    getPublishedArticles(),
  ]);

  if (!article) notFound();

  const html = article.body ? renderMarkdown(article.body) : null;

  const sameCategory = allPublished.filter(
    (a) => a.id !== article.id && a.category === article.category
  );
  const others = allPublished.filter(
    (a) => a.id !== article.id && a.category !== article.category
  );
  const related = [...sameCategory, ...others].slice(0, 3);

  return (
    <>
      <Navbar />
      <main className="bg-white pt-16 lg:pt-[4.5rem]">
        {/* Breadcrumb */}
        <section className="border-b border-line bg-surface/60">
          <div className="container-v py-4">
            <Reveal immediate>
              <nav className="flex flex-wrap items-center gap-1.5 text-[0.78rem] text-ink">
                <Link href="/" className="hover:text-brand">Inicio</Link>
                <ChevronRight className="h-3.5 w-3.5 text-ink/50" />
                <Link href="/blog" className="hover:text-brand">Blog</Link>
                <ChevronRight className="h-3.5 w-3.5 text-ink/50" />
                <span className="line-clamp-1 font-medium text-navy">{article.title}</span>
              </nav>
            </Reveal>
          </div>
        </section>

        {/* Hero editorial: foto a sangre completa, sin texto encima */}
        <section className="relative">
          <Reveal immediate>
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-ink-900 sm:aspect-[16/8] lg:aspect-[2.6/1]">
              {article.coverUrl ? (
                <Image
                  src={article.coverUrl}
                  alt={article.title}
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover"
                />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-navy to-ink-900" />
              )}
            </div>
          </Reveal>
        </section>

        {/* Masthead: categoría, título y autor comparten la misma columna que el cuerpo */}
        <section className="container-v pt-10 sm:pt-14">
          <div className="mx-auto max-w-[900px]">
            <Reveal immediate>
              {article.category && (
                <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-brand">
                  <span className="h-px w-8 bg-[#3f9d6b]" />
                  {article.category}
                </p>
              )}
              <h1 className="mt-4 font-display text-[2rem] font-bold leading-[1.06] tracking-tight text-navy sm:text-[2.6rem] lg:text-[3.2rem]">
                {article.title}
              </h1>
              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-[0.72rem] font-bold text-brand">
                  {(article.author ?? "V").slice(0, 2).toUpperCase()}
                </span>
                <span className="text-[0.88rem] text-ink">
                  {article.author} · {formatDate(article.publishedAt)}
                </span>
                {article.readMin && (
                  <>
                    <span className="text-ink/30">·</span>
                    <span className="inline-flex items-center gap-1.5 text-[0.88rem] text-ink">
                      <Clock className="h-3.5 w-3.5" />
                      {article.readMin} min de lectura
                    </span>
                  </>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* Cuerpo */}
        <article className="container-v pb-12 sm:pb-14">
          <div className="mx-auto max-w-[900px]">
            {article.excerpt && (
              <Reveal>
                <p className="mt-8 text-[1.22rem] font-medium leading-relaxed text-navy">
                  {article.excerpt}
                </p>
              </Reveal>
            )}

            {html && (
              <Reveal>
                <div
                  className="article-prose mt-8"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              </Reveal>
            )}
          </div>
        </article>

        {/* Relacionados */}
        {related.length > 0 && (
          <section className="border-t border-line bg-surface/50">
            <div className="container-v py-14">
              <Reveal>
                <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ink/70">
                  <span className="h-px w-8 bg-brand/50" />
                  Sigue leyendo
                </p>
                <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
                  Artículos relacionados
                </h2>
              </Reveal>

              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((a, i) => (
                  <Reveal key={a.id} delay={Math.min(i * 0.06, 0.18)}>
                    <Link
                      href={`/blog/${a.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgba(10,16,32,0.5)]"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-surface">
                        {a.coverUrl && (
                          <Image
                            src={a.coverUrl}
                            alt={a.title}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                          />
                        )}
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        {(a.category || a.readMin) && (
                          <p className="flex items-center gap-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.1em] text-brand">
                            {a.category}
                            {a.readMin && (
                              <>
                                <span className="text-ink/40">·</span>
                                <span className="inline-flex items-center gap-1 text-ink/70">
                                  <Clock className="h-3 w-3" />
                                  {a.readMin} min
                                </span>
                              </>
                            )}
                          </p>
                        )}
                        <h3 className="mt-2 font-display text-[1.1rem] font-bold leading-snug tracking-tight text-navy">
                          {a.title}
                        </h3>
                        {a.excerpt && (
                          <p className="mt-2 flex-1 text-[0.84rem] leading-relaxed text-ink">
                            {a.excerpt}
                          </p>
                        )}
                        <span className="mt-4 inline-flex items-center gap-1.5 text-[0.82rem] font-semibold text-brand">
                          Leer artículo
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA */}
        <section className="container-v py-16">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl bg-ink-900 px-8 py-14 text-white sm:px-12 sm:py-16">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_90%_-10%,rgba(36,86,230,0.22)_0%,transparent_55%)]"
              />
              <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div>
                  <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white/70">
                    <span className="h-px w-8 bg-brand" />
                    Mizar
                  </p>
                  <h2 className="mt-4 max-w-md font-display text-2xl font-bold leading-[1.1] tracking-tight text-white sm:text-[2.2rem]">
                    ¿Buscas un inmueble para tu operación?
                  </h2>
                  <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-white/70">
                    Cuéntanos qué necesitas y te respondemos en menos de 24 horas con opciones que encajen con tu operación.
                  </p>
                </div>
                <div className="flex lg:justify-end">
                  <Link
                    href="/contacto"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-6 py-3.5 text-[0.95rem] font-semibold text-white transition-colors hover:bg-brand-dark"
                  >
                    Hablar con un asesor
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
