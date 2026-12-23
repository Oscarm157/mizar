"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Plus, Pencil, Trash2, Star, Check, ArrowLeft, Search, ExternalLink, FileSpreadsheet } from "lucide-react";
import {
  CATEGORIAS,
  categoriaInfo,
  formatM2,
  priceLabel,
  tipoLabel,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import PropertyForm, { type AdvisorOption } from "./PropertyForm";
import { propertyToDraft, type Draft } from "./propertyDraft";
import {
  createPropertyAction,
  updatePropertyAction,
  deletePropertyAction,
  setDestacadoAction,
} from "@/app/admin/propiedades/actions";

import PropTabs from "./PropTabs";

type View = { mode: "list" } | { mode: "form"; editingId: string | null; draft?: Draft };

type StatusTab = "all" | "published" | "draft";

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "published", label: "Publicadas" },
  { key: "draft", label: "Borradores" },
];

const ORDER = CATEGORIAS.map((c) => c.value);

export default function PropertyManager({
  initialProperties,
  advisors,
  startInForm = false,
  showEstados = false,
  verBorradores = false,
}: {
  initialProperties: Property[];
  advisors: AdvisorOption[];
  startInForm?: boolean;
  /** Muestra la pestaña Estados (solo administradores). */
  showEstados?: boolean;
  verBorradores?: boolean;
}) {
  const [list, setList] = useState<Property[]>(initialProperties);
  const [view, setView] = useState<View>(
    startInForm ? { mode: "form", editingId: null } : { mode: "list" }
  );
  const [toast, setToast] = useState("");
  const [selectedCats, setSelectedCats] = useState<Set<string>>(new Set());
  const [statusTab, setStatusTab] = useState<StatusTab>(verBorradores ? "draft" : "all");
  const [q, setQ] = useState("");
  const [isPending, startTransition] = useTransition();
  const reduce = useReducedMotion();

  const toggleCat = (c: string) =>
    setSelectedCats((s) => {
      const n = new Set(s);
      if (n.has(c)) n.delete(c);
      else n.add(c);
      return n;
    });

  function flash(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2600);
  }

  function handleSave(p: Property) {
    const editingId = view.mode === "form" ? view.editingId : null;
    const done = p.status === "published" ? "Propiedad publicada" : "Guardada como borrador";
    startTransition(async () => {
      try {
        if (editingId) {
          const updated = await updatePropertyAction(editingId, p);
          setList((cur) => cur.map((x) => (x.id === editingId ? updated : x)));
          flash(done);
        } else {
          const created = await createPropertyAction(p);
          setList((cur) => [created, ...cur]);
          flash(done);
        }
        setView({ mode: "list" });
      } catch {
        flash("No se pudo guardar. Intenta de nuevo.");
      }
    });
  }

  function handleToggleDestacado(p: Property) {
    const next = !p.destacado;
    setList((cur) => cur.map((x) => (x.id === p.id ? { ...x, destacado: next } : x)));
    startTransition(async () => {
      try {
        await setDestacadoAction(p.id, next);
      } catch {
        setList((cur) => cur.map((x) => (x.id === p.id ? { ...x, destacado: !next } : x)));
        flash("No se pudo actualizar el destacado.");
      }
    });
  }

  function handleDelete(p: Property) {
    const prev = list;
    setList((cur) => cur.filter((x) => x.id !== p.id));
    startTransition(async () => {
      try {
        await deletePropertyAction(p.id, p.slug);
        flash("Propiedad eliminada");
      } catch {
        setList(prev);
        flash("No se pudo eliminar.");
      }
    });
  }

  if (view.mode === "form") {
    return (
      <div className="container-v py-8">
        <button
          type="button"
          onClick={() => setView({ mode: "list" })}
          className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[0.82rem] font-semibold text-navy shadow-sm transition-colors hover:border-brand/40"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al listado
        </button>
        <PropertyForm
          initial={view.draft}
          advisors={advisors}
          saving={isPending}
          onSave={handleSave}
          onCancel={() => setView({ mode: "list" })}
        />
      </div>
    );
  }

  const statusCounts = {
    all: list.length,
    published: list.filter((p) => p.status === "published").length,
    draft: list.filter((p) => p.status === "draft").length,
  };
  const needle = q.trim().toLowerCase();
  const visible = (statusTab === "all" ? list : list.filter((p) => p.status === statusTab)).filter(
    (p) =>
      !needle ||
      `${p.title} ${p.city} ${stateName(p.estado)} ${p.desarrollo ?? ""}`.toLowerCase().includes(needle)
  );
  const catsPresent = ORDER.filter((c) => visible.some((p) => p.categoria === c));
  const visibleCats = selectedCats.size === 0 ? catsPresent : catsPresent.filter((c) => selectedCats.has(c));

  return (
    <div className="container-v py-8">
      {showEstados && <PropTabs active="propiedades" />}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">
            Propiedades
          </h1>
          <p className="mt-1 text-[0.85rem] text-ink">
            {list.length} propiedades · {statusCounts.published} publicadas ·{" "}
            {list.filter((p) => p.destacado).length} TOP
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {showEstados && (
            <Link
              href="/admin/propiedades/importar"
              className="inline-flex items-center gap-2 rounded-lg border-2 border-line bg-white px-4 py-2 text-[0.88rem] font-semibold text-navy transition-colors hover:bg-surface"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Subir desde Excel
            </Link>
          )}
          <button
            type="button"
            onClick={() => setView({ mode: "form", editingId: null })}
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Agregar propiedad
          </button>
        </div>
      </div>

      {/* Filtro por estado de publicación */}
      <div className="mt-6 flex flex-wrap items-center gap-0.5 self-start rounded-xl border border-line bg-surface p-0.5 sm:w-fit">
        {STATUS_TABS.map((t) => {
          const active = statusTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusTab(t.key)}
              aria-pressed={active}
              className={`relative inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[0.82rem] font-semibold transition-colors ${
                active ? "text-navy" : "text-ink hover:text-navy"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="prop-status-tab-bg"
                  className="absolute inset-0 rounded-[9px] border border-[#c8d4e6] bg-white"
                  transition={
                    reduce ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 36 }
                  }
                />
              )}
              <span className="relative z-10">{t.label}</span>
              <span
                className={`relative z-10 rounded-full px-1.5 text-[0.7rem] font-bold tabular-nums ${
                  active ? "bg-surface text-navy" : "text-ink/50"
                }`}
              >
                {statusCounts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      <label className="relative mt-3 block max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, ciudad o estado"
          className="w-full rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-[0.88rem] text-navy outline-none focus:border-brand"
        />
      </label>

      {/* Filtros por categoría */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCats(new Set())}
          className={`rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors ${
            selectedCats.size === 0
              ? "bg-brand text-white"
              : "border border-line bg-white text-navy hover:border-brand/40"
          }`}
        >
          Todas
        </button>
        {catsPresent.map((cat) => {
          const count = visible.filter((p) => p.categoria === cat).length;
          const active = selectedCats.has(cat);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => toggleCat(cat)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors ${
                active
                  ? "bg-brand text-white"
                  : "border border-line bg-white text-navy hover:border-brand/40"
              }`}
            >
              {categoriaInfo[cat].label}
              <span
                className={`rounded-full px-1.5 text-[0.7rem] font-bold tabular-nums ${
                  active ? "bg-white/20 text-white" : "bg-brand-light text-brand"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-8 space-y-12">
        {visibleCats.length === 0 && (
          <div className="rounded-xl border border-line bg-surface px-6 py-14 text-center">
            <p className="text-[0.95rem] font-semibold text-navy">
              {statusTab === "draft"
                ? "No hay propiedades en borrador"
                : statusTab === "published"
                  ? "No hay propiedades publicadas"
                  : "Aún no hay propiedades"}
            </p>
            <p className="mt-1 text-[0.85rem] text-ink">
              Ajusta los filtros o agrega una propiedad con el botón de arriba.
            </p>
          </div>
        )}
        {visibleCats.map((cat) => {
          const items = visible.filter((p) => p.categoria === cat);
          if (items.length === 0) return null;
          return (
            <section key={cat}>
              <div className="flex items-baseline gap-2">
                <h2 className="font-display text-lg font-bold tracking-tight text-navy sm:text-xl">
                  {categoriaInfo[cat].label}
                </h2>
                <span className="text-[0.85rem] font-medium text-ink">· {items.length}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {items.map((p) => (
                  <article
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-line bg-white shadow-[0_10px_30px_-12px_rgba(22,32,58,0.25)]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface">
                      {p.image ? (
                        <Image
                          src={p.image}
                          alt={p.title}
                          fill
                          sizes="(max-width: 1024px) 50vw, 280px"
                          className={`object-cover ${p.status === "draft" ? "opacity-50 grayscale" : ""}`}
                          unoptimized
                        />
                      ) : null}
                      <span className="absolute left-2.5 top-2.5 rounded-md bg-white/90 px-2 py-0.5 text-[0.66rem] font-semibold text-navy backdrop-blur-sm">
                        {tipoLabel[p.tipo]}
                      </span>
                      {p.destacado && (
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-brand px-2 py-0.5 text-[0.62rem] font-bold uppercase tracking-wider text-white">
                          <Star className="h-3 w-3 fill-current" />
                          TOP
                        </span>
                      )}
                      {p.status === "draft" && (
                        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2 py-0.5 text-[0.66rem] font-semibold text-ink backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-ink/40" />
                          Borrador
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="text-[0.88rem] font-bold leading-tight text-navy">{p.title}</h3>
                      <p className="mt-1 text-[0.74rem] text-ink">
                        {p.city}, {stateName(p.estado)}
                      </p>
                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <span className="text-[0.92rem] font-extrabold text-navy">{priceLabel(p)}</span>
                        <span className="text-[0.72rem] text-ink">
                          {formatM2(p.terrenoM2) ?? formatM2(p.construccionM2) ?? ""}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={() => setView({ mode: "form", editingId: p.id, draft: propertyToDraft(p) })}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-[0.8rem] font-semibold text-navy transition-colors hover:border-brand/40 sm:w-auto sm:flex-1"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleDestacado(p)}
                          title={p.destacado ? "Quitar de TOP" : "Marcar como TOP"}
                          className={`grid h-9 flex-1 place-items-center rounded-lg sm:w-9 sm:flex-none border transition-colors disabled:opacity-50 ${
                            p.destacado
                              ? "border-brand bg-brand-light text-brand"
                              : "border-line text-ink hover:border-brand/40"
                          }`}
                        >
                          <Star className={`h-4 w-4 ${p.destacado ? "fill-current" : ""}`} />
                        </button>
                        {p.status === "published" && (
                          <a
                            href={`/propiedades/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Ver en el sitio"
                            className="grid h-9 flex-1 place-items-center rounded-lg sm:w-9 sm:flex-none border border-line text-ink transition-colors hover:border-brand/40"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            if (window.confirm(`¿Eliminar "${p.title}"? No se puede deshacer.`)) handleDelete(p);
                          }}
                          title="Eliminar"
                          className="grid h-9 flex-1 place-items-center rounded-lg sm:w-9 sm:flex-none border border-line text-ink transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-[0.85rem] font-semibold text-white shadow-lg">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4 text-brand-light" />
            {toast}
          </span>
        </div>
      )}
    </div>
  );
}
