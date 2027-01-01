"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Search,
  Clock,
  ArrowRight,
  CheckCircle2,
  Tag,
  LayoutGrid,
  Loader2,
} from "lucide-react";
import Reveal from "@/components/Reveal";
import { CONTACT } from "@/lib/contact";
import type { ArticleRow } from "@/lib/blog/data";

function formatDate(d: Date | string | null): string {
  if (!d) return "";
  return new Date(d).toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function BlogContent({ articles }: { articles: ArticleRow[] }) {
  const featured = articles.find((a) => a.featured);
  // Solo el primer destacado va al slot grande; el resto (incluidos otros
  // marcados como featured) baja a la rejilla para no desaparecer.
  const rest = articles.filter((a) => a.id !== featured?.id);
  const secondary = rest.slice(0, 2);

  const catOrder: string[] = [];
  const catCount: Record<string, number> = {};
  for (const a of rest) {
    const c = a.category ?? "";
    if (c && !(c in catCount)) catOrder.push(c);
    if (c) catCount[c] = (catCount[c] ?? 0) + 1;
  }
  const categories = ["Todos", ...catOrder];

  const [category, setCategory] = useState("Todos");
  const [query, setQuery] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [subError, setSubError] = useState(false);

  async function handleSubscribe(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (subscribing) return;
    const data = new FormData(e.currentTarget);
    setSubscribing(true);
    setSubError(false);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("correo") ?? ""),
          honeypot: String(data.get("website") ?? ""),
        }),
      });
      if (!res.ok) throw new Error("request failed");
      setSubscribed(true);
    } catch {
      setSubError(true);
    } finally {
      setSubscribing(false);
    }
  }

  const filtered = rest.filter((a) => {
    const byCat = category === "Todos" || a.category === category;
    const byQuery =
      query.trim() === "" ||
      (a.title ?? "").toLowerCase().includes(query.trim().toLowerCase());
    return byCat && byQuery;
  });

  if (articles.length === 0) {
    return (
      <section className="container-v py-24 text-center">
        <p className="text-ink">Próximamente. El primer artículo está en camino.</p>
      </section>
    );
  }

  return (
    <>
      {/* 1. Hero: texto + buscador */}
      <section className="container-v grid items-end gap-10 py-14 lg:grid-cols-2 lg:gap-12 lg:py-16">
        <Reveal immediate>
          <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ink/70">
            <span className="h-px w-8 bg-brand/50" />
            Blog
          </p>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.04] tracking-tight text-navy sm:text-5xl lg:text-[3.4rem]">
            Guías para invertir en terrenos y propiedades en México.
          </h1>
          <p className="mt-5 max-w-md text-[1.02rem] leading-relaxed text-ink">
            Contenido para inversionistas, empresas y tomadores de decisión que
            buscan información clave para su portafolio.
          </p>
        </Reveal>

        <Reveal immediate delay={0.08}>
          <div className="relative overflow-hidden rounded-2xl border border-line border-t-[3px] border-t-brand bg-white p-6 shadow-[0_30px_70px_-34px_rgba(10,16,32,0.55)] sm:p-7">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl"
            />
            <div className="relative">
              <p className="flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-brand">
                <Search className="h-3.5 w-3.5" />
                Encuentra un artículo
              </p>
              <div className="relative mt-4">
                <Search className="absolute left-4 top-1/2 h-[1.05rem] w-[1.05rem] -translate-y-1/2 text-ink/50" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por título..."
                  className="w-full rounded-xl border border-line bg-surface/60 py-3.5 pl-11 pr-4 text-[0.95rem] text-navy outline-none transition-colors placeholder:text-ink/50 focus:border-brand focus:bg-white"
                />
              </div>
              {catOrder.length > 0 && (
                <>
                  <p className="mt-6 text-[0.82rem] font-semibold text-navy">
                    Explorar por categoría
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`rounded-full px-3.5 py-1.5 text-[0.82rem] font-medium transition-colors ${
                          category === c
                            ? "bg-brand text-white"
                            : "border border-line bg-white text-navy hover:border-brand/40"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2. Destacado + secundarios */}
      {featured && (
        <section className="container-v pb-16">
          <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <Reveal>
              <Link
                href={`/blog/${featured.slug}`}
                className="group relative block h-full min-h-[24rem] overflow-hidden rounded-3xl bg-ink-900 lg:min-h-[32rem]"
              >
                {featured.coverUrl && (
                  <Image
                    src={featured.coverUrl}
                    alt={featured.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 740px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    priority
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/55 to-ink-900/10" />
                <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9 lg:p-10">
                  <span className="inline-flex items-center rounded-full bg-brand px-3 py-1 text-[0.66rem] font-bold uppercase tracking-[0.14em] text-white">
                    Destacado
                  </span>
                  <p className="mt-4 text-[0.74rem] font-semibold uppercase tracking-[0.16em] text-white/70">
                    {featured.category} · {featured.readMin} min de lectura
                  </p>
                  <h2 className="mt-3 max-w-2xl font-display text-2xl font-bold leading-[1.08] tracking-tight text-white sm:text-3xl lg:text-[2.4rem]">
                    {featured.title}
                  </h2>
                  {featured.excerpt && (
                    <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-white/75">
                      {featured.excerpt}
                    </p>
                  )}
                  <div className="mt-6 flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-[0.72rem] font-bold text-white">
                      {(featured.author ?? "V").slice(0, 2).toUpperCase()}
                    </span>
                    <span className="text-[0.84rem] text-white/85">
                      {featured.author} · {formatDate(featured.publishedAt)}
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>

            <div className="flex flex-col gap-5">
              {secondary.map((a, i) => (
                <Reveal key={a.id} delay={0.08 + i * 0.08} className="flex-1">
                  <Link
                    href={`/blog/${a.slug}`}
                    className="group relative block h-full min-h-[11rem] overflow-hidden rounded-3xl bg-ink-900"
                  >
                    {a.coverUrl && (
                      <Image
                        src={a.coverUrl}
                        alt={a.title}
                        fill
                        sizes="(max-width: 1024px) 100vw, 420px"
                        className="object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/45 to-ink-900/5" />
                    <div className="absolute inset-x-0 bottom-0 p-6">
                      <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/70">
                        {a.category} · {a.readMin} min
                      </p>
                      <h3 className="mt-2 font-display text-[1.15rem] font-bold leading-snug tracking-tight text-white">
                        {a.title}
                      </h3>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Filtros por categoría */}
      {catOrder.length > 0 && (
        <section className="container-v pb-16">
          <Reveal>
            <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ink/70">
              <span className="h-px w-8 bg-brand/50" />
              Explora por tema
            </p>
          </Reveal>
          <Reveal>
            <div className="mt-6 flex flex-wrap gap-2.5">
              {categories.map((c) => {
                const isActive = category === c;
                const count = c === "Todos" ? rest.length : catCount[c];
                const Icon = c === "Todos" ? LayoutGrid : Tag;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.88rem] font-semibold transition-all duration-200 ${
                      isActive
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-white text-navy hover:border-brand/40"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isActive ? "text-white" : "text-brand"}`} />
                    {c}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[0.7rem] font-bold tabular-nums ${
                        isActive ? "bg-white/20 text-white" : "bg-brand-light text-brand"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>
        </section>
      )}

      {/* 4. Grid de artículos */}
      <section className="container-v pb-16">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
              {category === "Todos" ? "Todos los artículos" : category}
            </h2>
            <span className="text-[0.85rem] text-ink">
              {filtered.length} {filtered.length === 1 ? "artículo" : "artículos"}
            </span>
          </div>
        </Reveal>

        {filtered.length === 0 ? (
          <p className="mt-10 text-[0.95rem] text-ink">
            No hay artículos para esta búsqueda.
          </p>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((a, i) => (
              <Reveal key={a.id} delay={Math.min(i * 0.05, 0.2)}>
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
                    <h3 className="mt-2 font-display text-[1.1rem] font-bold leading-snug tracking-tight text-navy">
                      {a.title}
                    </h3>
                    {a.excerpt && (
                      <p className="mt-2 flex-1 text-[0.84rem] leading-relaxed text-ink">
                        {a.excerpt}
                      </p>
                    )}
                    <div className="mt-4 border-t border-line pt-3.5">
                      <span className="text-[0.76rem] text-ink">
                        {a.author} · {formatDate(a.publishedAt)}
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* 5. Newsletter dark */}
      <section className="container-v pb-16">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-ink-900 px-8 py-14 text-white sm:px-12 sm:py-16">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_120%_at_90%_-10%,rgba(36,86,230,0.22)_0%,transparent_55%)]"
            />
            <div className="relative grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div>
                <p className="flex items-center gap-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-white/70">
                  <span className="h-px w-8 bg-brand" />
                  Newsletter
                </p>
                <h2 className="mt-4 max-w-md font-display text-2xl font-bold leading-[1.1] tracking-tight text-white sm:text-[2.2rem]">
                  Recibe los insights antes que nadie.
                </h2>
                <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-white/70">
                  Oportunidades de inversión y guías, directo a tu correo.
                </p>
                <p className="mt-6 text-[0.92rem] text-white/55">
                  ¿Tienes una pregunta sobre el mercado?{" "}
                  <a
                    href={`mailto:${CONTACT.email}?subject=Consulta%20sobre%20real%20estate`}
                    className="font-semibold text-white underline-offset-4 hover:underline"
                  >
                    Escríbenos
                  </a>
                  .
                </p>
              </div>

              {subscribed ? (
                <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-6">
                  <CheckCircle2 className="h-7 w-7 shrink-0 text-brand-light" />
                  <p className="text-[0.95rem] font-semibold text-white">
                    Gracias. Tu suscripción quedó registrada.
                  </p>
                </div>
              ) : (
                <div>
                  <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubscribe}>
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      className="sr-only"
                      style={{ position: "absolute", left: "-9999px" }}
                    />
                    <input
                      required
                      name="correo"
                      type="email"
                      placeholder="Ej.: tu@correo.com"
                      className="w-full rounded-lg border border-white/15 bg-white/10 px-4 py-3 text-[0.92rem] text-white outline-none placeholder:text-white/50 focus:border-brand"
                    />
                    <button
                      type="submit"
                      disabled={subscribing}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-[0.92rem] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
                    >
                      {subscribing ? "Enviando..." : "Suscribirme"}
                      {subscribing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                    </button>
                  </form>
                  {subError && (
                    <p className="mt-2 text-[0.82rem] font-medium text-red-300">
                      No se pudo completar la suscripción, intenta de nuevo.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
