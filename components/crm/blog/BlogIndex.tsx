"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import type { ArticleRow } from "@/lib/blog/data";

type TabKey = "all" | "published" | "draft";

const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "published", label: "Publicadas" },
  { key: "draft", label: "Borradores" },
];

const STATUS_META = {
  draft: {
    label: "Borrador",
    cls: "border-line bg-surface text-ink/70",
    dot: "bg-ink/30",
  },
  published: {
    label: "Publicada",
    cls: "border-brand/30 bg-brand-light text-brand",
    dot: "bg-brand",
  },
} as const;

function StatusPill({ status }: { status: string }) {
  const m = STATUS_META[status as keyof typeof STATUS_META] ?? STATUS_META.draft;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-medium ${m.cls}`}>
      <span className={`size-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

function Thumb({ url, title }: { url: string | null; title: string }) {
  if (url) {
    return (
      <span className="block size-12 shrink-0 overflow-hidden rounded-lg border-2 border-line bg-surface sm:size-[52px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt=""
          loading="lazy"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      title={title}
      className="grid size-12 shrink-0 place-items-center rounded-lg border-2 border-line bg-surface text-ink/30 sm:size-[52px]"
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-5">
        <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" />
        <path d="m4 17 4.5-4.5L13 17l3-3 4 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function BlogIndex({ articles }: { articles: ArticleRow[] }) {
  const reduce = useReducedMotion();
  const [tab, setTab] = useState<TabKey>("all");
  const [query, setQuery] = useState("");

  const counts = useMemo(
    () => ({
      all: articles.length,
      published: articles.filter((a) => a.status === "published").length,
      draft: articles.filter((a) => a.status === "draft").length,
    }),
    [articles],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (tab !== "all" && a.status !== tab) return false;
      if (!q) return true;
      return (a.title ?? "").toLowerCase().includes(q);
    });
  }, [articles, tab, query]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        {/* Tabs de estado */}
        <div className="flex flex-wrap items-center gap-0.5 self-start rounded-xl border-2 border-line bg-surface p-0.5">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-pressed={active}
                className={`relative inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                  active ? "text-navy" : "text-ink/70 hover:text-ink"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="blog-tab-bg"
                    className="absolute inset-0 rounded-[9px] border border-[#c8d4e6] bg-white"
                    transition={
                      reduce ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }
                    }
                  />
                )}
                <span className="relative z-10">{t.label}</span>
                <span
                  className={`tabular-nums relative z-10 rounded-full px-1.5 text-[11px] ${
                    active ? "bg-surface text-ink" : "text-ink/40"
                  }`}
                >
                  {counts[t.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Búsqueda + CTA */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-72 lg:flex-none">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-ink/40"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
              <path d="m20 20-3.2-3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por título"
              className="vt-input pl-[2.1rem]"
            />
          </div>
          <Link href="/admin/blog/new" className="btn-primary btn-sm whitespace-nowrap">
            Nuevo artículo
          </Link>
        </div>
      </div>

      <div className="panel-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
          <span className="text-[12.5px] text-ink/70">
            <span className="tabular-nums font-medium text-ink">{rows.length}</span>{" "}
            {rows.length === 1 ? "artículo" : "artículos"}
            {query.trim() && (
              <span className="text-ink/40"> para &ldquo;{query.trim()}&rdquo;</span>
            )}
          </span>
          <span className="text-[12.5px] text-ink/70">
            <span className="tabular-nums font-medium text-brand">{counts.published}</span>{" "}
            publicados
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden className="mb-3 size-7 text-ink/30">
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5" />
              <path d="m20 20-3.2-3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <p className="text-[14px] font-medium text-navy">
              {query ? "Sin coincidencias" : "Aún no hay artículos"}
            </p>
            <p className="mt-1 max-w-xs text-[13px] text-ink/60">
              {query
                ? "Ajusta la búsqueda o el filtro de estado."
                : "Crea el primero usando el botón de arriba."}
            </p>
          </div>
        ) : (
          <ul>
            {rows.map((a) => (
              <li key={a.id} className="border-b border-line last:border-b-0">
                <Link
                  href={`/admin/blog/${a.id}`}
                  className="group flex items-center gap-3.5 px-4 py-3 transition-colors hover:bg-surface sm:gap-4"
                >
                  <Thumb url={a.coverUrl ?? null} title={a.title} />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      {a.featured && (
                        <svg viewBox="0 0 24 24" aria-hidden className="size-3.5 shrink-0 text-brand">
                          <path
                            d="m12 3 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9L12 3Z"
                            fill="currentColor"
                          />
                        </svg>
                      )}
                      <h3 className="truncate text-[14px] font-semibold text-navy transition-colors group-hover:text-brand">
                        {a.title}
                      </h3>
                    </div>
                    {a.excerpt && (
                      <p className="mt-0.5 truncate text-[12.5px] text-ink/70">{a.excerpt}</p>
                    )}
                  </div>

                  <div className="hidden w-28 shrink-0 md:block">
                    {a.category ? (
                      <span className="rounded-full bg-brand-light px-2 py-0.5 text-[11px] font-medium text-brand">
                        {a.category}
                      </span>
                    ) : (
                      <span className="text-[12.5px] text-ink/40">—</span>
                    )}
                  </div>

                  <div className="hidden w-32 shrink-0 flex-col items-end gap-0.5 text-right lg:flex">
                    <span className="tabular-nums text-[12.5px] text-ink">
                      {a.updatedAt
                        ? new Date(a.updatedAt).toLocaleDateString("es-MX", {
                            day: "numeric",
                            month: "short",
                          })
                        : "—"}
                    </span>
                  </div>

                  <div className="shrink-0">
                    <StatusPill status={a.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
