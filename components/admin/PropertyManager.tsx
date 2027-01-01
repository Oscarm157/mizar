"use client";

import { PageHeader } from "@/components/crm/PageShell";
import { useState, useTransition } from "react";
import Image from "next/image";
import { Plus, Pencil, Trash2, Star, Check, ArrowLeft, Search, ChevronDown, ExternalLink } from "lucide-react";
import {
  CATEGORIAS,
  categoriaInfo,
  formatM2,
  priceLabel,
  nombreTipo,
  type TipoPropio,
  type Property,
} from "@/components/propiedades/data";
import { useLocalStorage } from "@/lib/use-client-store";
import { stateName } from "@/lib/mexicoStates";
import PropertyForm, { type AdvisorOption } from "./PropertyForm";
import { propertyToDraft, type Draft } from "./propertyDraft";
import {
  createPropertyAction,
  updatePropertyAction,
  deletePropertyAction,
  setDestacadoAction,
} from "@/app/admin/propiedades/actions";


type View = { mode: "list" } | { mode: "form"; editingId: string | null; draft?: Draft };

type StatusTab = "all" | "published" | "draft";

const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: "all", label: "Todas" },
  { key: "published", label: "Publicadas" },
  { key: "draft", label: "Borradores" },
];

const CERRADAS = "mizar:propiedades-contraidas";

const ORDER = CATEGORIAS.map((c) => c.value);

export default function PropertyManager({
  initialProperties,
  advisors,
  tipos,
  startInForm = false,
  verBorradores = false,
}: {
  initialProperties: Property[];
  advisors: AdvisorOption[];
  tipos: TipoPropio[];
  startInForm?: boolean;
  verBorradores?: boolean;
}) {
  const [list, setList] = useState<Property[]>(initialProperties);
  const [view, setView] = useState<View>(
    startInForm ? { mode: "form", editingId: null } : { mode: "list" }
  );
  const [toast, setToast] = useState("");
  const [cat, setCat] = useState("");
  // Secciones contraídas: se recuerdan en este navegador.
  const cerradasRaw = useLocalStorage(CERRADAS, [CERRADAS]);
  const guardarCerradas = (v: string[]) => {
    localStorage.setItem(CERRADAS, v.join(","));
    window.dispatchEvent(new Event(CERRADAS));
  };
  const [statusTab, setStatusTab] = useState<StatusTab>(verBorradores ? "draft" : "all");
  const [q, setQ] = useState("");
  const [isPending, startTransition] = useTransition();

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
      <div className="container-v py-6">
        <button
          type="button"
          onClick={() => setView({ mode: "list" })}
          className="mb-6 inline-flex items-center gap-1.5 rounded-full border-2 border-line bg-white px-3.5 py-1.5 text-[0.82rem] font-semibold text-navy shadow-sm transition-colors hover:border-brand/40"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver al listado
        </button>
        <PropertyForm
          initial={view.draft}
          advisors={advisors}
          tipos={tipos}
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
  const visibleCats = cat ? catsPresent.filter((c) => c === cat) : catsPresent;
  // Las pestañas no aparecen y desaparecen al filtrar: salen de todo el inventario.
  const catsLista = ORDER.filter((c) => list.some((p) => p.categoria === c));
  const cerradas = (cerradasRaw ?? "").split(",").filter(Boolean);
  const todasCerradas = visibleCats.every((c) => cerradas.includes(c));

  return (
    <div className="container-v py-6">
      <PageHeader
        title="Propiedades"
        description={`${list.length} propiedades · ${statusCounts.published} publicadas · ${list.filter((p) => p.destacado).length} TOP`}
        actions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setView({ mode: "form", editingId: null })}
            className="inline-flex items-center min-h-11 gap-2 rounded-lg bg-brand px-5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Agregar propiedad
          </button>
        </div>
        }
      />

      {/* Tipo de propiedad, búsqueda y publicación en una sola barra */}
      <div className="rounded-2xl border-2 border-line bg-white p-3 sm:p-4">
        <div role="group" aria-label="Tipo de propiedad" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {[{ key: "", label: "Todas", n: visible.length }, ...catsLista.map((c) => ({ key: c as string, label: categoriaInfo[c].label, n: visible.filter((p) => p.categoria === c).length }))].map((t) => {
            const on = cat === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setCat(t.key)}
                aria-pressed={on}
                className={`inline-flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg border-2 px-3 text-left text-[0.88rem] font-semibold leading-tight transition-colors sm:min-h-10 sm:px-3.5 ${
                  on ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"
                }`}
              >
                {t.label}
                <span className={`tabular-nums ${on ? "text-white" : "font-medium text-ink"}`}>{t.n}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t-2 border-line pt-3">
          <label className="relative block min-w-0 basis-full sm:max-w-md sm:flex-1 sm:basis-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Buscar propiedad"
              placeholder="Buscar por nombre, ciudad o estado"
              className="h-11 w-full rounded-lg border-2 border-line bg-white pl-9 pr-3 text-[0.92rem] text-navy outline-none placeholder:text-ink focus:border-navy sm:h-10"
            />
          </label>
          <select
            value={statusTab}
            onChange={(e) => setStatusTab(e.target.value as StatusTab)}
            aria-label="Publicación"
            className="h-11 min-w-0 flex-1 rounded-lg border-2 border-line bg-white px-3 text-[0.92rem] font-semibold sm:flex-none text-navy outline-none focus:border-navy sm:h-10"
          >
            {STATUS_TABS.map((t) => (
              <option key={t.key} value={t.key}>{`${t.label} (${statusCounts[t.key]})`}</option>
            ))}
          </select>
          {!cat && !needle && visibleCats.length > 1 && (
            <button
              type="button"
              onClick={() => guardarCerradas(todasCerradas ? [] : visibleCats)}
              className="ml-auto min-h-11 cursor-pointer px-2 text-[0.9rem] font-semibold text-navy underline underline-offset-4 sm:min-h-10"
            >
              {todasCerradas ? "Abrir todas" : "Contraer todas"}
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {visibleCats.length === 0 && (
          <div className="rounded-2xl border-2 border-line bg-white px-6 py-14 text-center">
            <p className="text-[0.95rem] font-semibold text-navy">
              {needle
                ? "Sin coincidencias"
                : statusTab === "draft"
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
        {visibleCats.map((c) => {
          const items = visible.filter((p) => p.categoria === c);
          if (items.length === 0) return null;
          // Al buscar o elegir un solo tipo, siempre se ve abierto.
          const abierta = Boolean(needle || cat) || !cerradas.includes(c);
          return (
            <section key={c} className="overflow-hidden rounded-2xl border-2 border-line bg-white">
              <h2>
                <button
                  type="button"
                  disabled={Boolean(needle || cat)}
                  aria-expanded={abierta}
                  onClick={() => guardarCerradas(abierta ? [...cerradas, c] : cerradas.filter((x) => x !== c))}
                  className={`flex min-h-12 w-full items-center gap-2.5 bg-[#dde4f0] px-4 text-left font-display text-[1.02rem] font-semibold text-navy enabled:cursor-pointer enabled:hover:bg-[#cfd9ea] ${abierta ? "border-b-2 border-line" : ""}`}
                >
                  {categoriaInfo[c].label}
                  <span className="rounded-full bg-navy px-2 py-0.5 text-[0.78rem] tabular-nums text-white">{items.length}</span>
                  {!needle && !cat && (
                    <span className="ml-auto inline-flex items-center gap-1.5 font-sans text-[0.88rem]">
                      <span className={abierta ? "max-sm:sr-only" : ""}>{abierta ? "Contraer" : "Ver"}</span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${abierta ? "rotate-180" : ""}`} aria-hidden />
                    </span>
                  )}
                </button>
              </h2>

              {abierta && (
              <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 sm:gap-4 sm:p-4 lg:grid-cols-3 xl:grid-cols-4 min-[1600px]:grid-cols-5">
                {items.map((p) => (
                  <article
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-xl border-2 border-line bg-white shadow-[0_10px_30px_-12px_rgba(22,32,58,0.25)]"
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
                      <span className="absolute left-2.5 top-2.5 rounded-md bg-white/90 px-2 py-0.5 text-[0.72rem] font-semibold text-navy backdrop-blur-sm">
                        {nombreTipo({ ...p, tipoNombre: tipos.find((t) => t.value === p.tipo)?.label })}
                      </span>
                      {p.destacado && (
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-brand px-2 py-0.5 text-[0.72rem] font-bold text-white">
                          <Star className="h-3 w-3 fill-current" />
                          <span className="max-sm:sr-only">TOP</span>
                        </span>
                      )}
                      {p.status === "draft" && (
                        <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2 py-0.5 text-[0.72rem] font-semibold text-ink backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-ink/40" />
                          Borrador
                        </span>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col p-3.5">
                      <h3 className="text-[0.88rem] font-bold leading-tight text-navy">{p.title}</h3>
                      <p className="mt-1 text-[0.8rem] text-ink">
                        {p.city}, {stateName(p.estado)}
                      </p>
                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <span className="text-[0.92rem] font-extrabold text-navy">{priceLabel(p)}</span>
                        <span className="text-[0.8rem] text-ink">
                          {formatM2(p.terrenoM2) ?? formatM2(p.construccionM2) ?? ""}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={() => setView({ mode: "form", editingId: p.id, draft: propertyToDraft(p) })}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-line py-2 text-[0.8rem] font-semibold text-navy transition-colors hover:border-brand/40 sm:w-auto sm:flex-1"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleDestacado(p)}
                          title={p.destacado ? "Retirar de TOP" : "Marcar como TOP"}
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
                            className="grid h-9 flex-1 place-items-center rounded-lg sm:w-9 sm:flex-none border-2 border-line text-ink transition-colors hover:border-brand/40"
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
                          className="grid h-9 flex-1 place-items-center rounded-lg sm:w-9 sm:flex-none border-2 border-line text-ink transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
              )}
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
