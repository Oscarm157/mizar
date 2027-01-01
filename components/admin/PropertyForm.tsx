"use client";

import { defaultMapMode, RADIOS_KM } from "@/lib/mapa";
import { useState } from "react";
import { Check, ChevronDown, FileText, Plus, Send, Star, Undo2, X } from "lucide-react";
import {
  CATEGORIAS,
  ETAPAS_LEGALES,
  todosLosTipos,
  type TipoPropio,
  cuartosLabel,
  type Categoria,
  type Property,
  type PropertyStatus,
} from "@/components/propiedades/data";
import { STATES } from "@/lib/mexicoStates";
import { labelClass, inputClass, selectClass } from "./fieldStyles";
import AccordionSection from "./AccordionSection";
import PhotoUploader from "./PhotoUploader";
import {
  buildProperty,
  canSave,
  categoriaDefaults,
  draftSummary,
  emptyDraft,
  missingFields,
  suggestedDescuento,
  visibleGroups,
  type Draft,
} from "./propertyDraft";

export type AdvisorOption = { id: string; name: string; phone?: string };

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 text-[0.78rem] text-ink/75">{children}</p>;
}

function Select({
  value,
  onChange,
  children,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="relative">
      <select id={id} className={selectClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-ink/60" />
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  suffix,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: "text" | "number" | "url";
  suffix?: string;
  hint?: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        <input
          type={type}
          inputMode={type === "number" ? "decimal" : undefined}
          min={type === "number" ? 0 : undefined}
          className={`${inputClass} ${suffix ? (suffix.length > 2 ? "pr-14" : "pr-9") : ""}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-[0.8rem] font-medium text-ink/60">
            {suffix}
          </span>
        )}
      </div>
      {hint && <Hint>{hint}</Hint>}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  desc,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors ${
        checked ? "border-brand bg-brand-light" : "border-line bg-white hover:border-brand/40"
      }`}
    >
      <span>
        <span className="block text-[0.9rem] font-semibold text-navy">{label}</span>
        {desc && <span className="mt-0.5 block text-[0.78rem] leading-snug text-ink">{desc}</span>}
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand" : "bg-ink/20"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            checked ? "left-[1.375rem]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

export default function PropertyForm({
  initial,
  advisors,
  tipos,
  onSave,
  onCancel,
  saving = false,
}: {
  initial?: Draft;
  advisors: AdvisorOption[];
  tipos: TipoPropio[];
  onSave: (p: Property) => void;
  onCancel: () => void;
  saving?: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(initial ?? emptyDraft);
  const [open, setOpen] = useState<Set<number>>(new Set([1, 2, 3, 4, 5, 6, 7]));
  const [featureInput, setFeatureInput] = useState("");

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = (n: number) =>
    setOpen((s) => {
      const next = new Set(s);
      if (next.has(n)) next.delete(n);
      else next.add(n);
      return next;
    });

  const g = visibleGroups(draft);
  const saveable = canSave(draft) && !saving;
  const missing = missingFields(draft);
  const isPublished = draft.status === "published";
  const sugDesc = suggestedDescuento(draft);

  const complete = {
    basics: Boolean(draft.title.trim() && draft.categoria && draft.tipo),
    location: Boolean(draft.estado && draft.city.trim()),
    medidas: Boolean(draft.terrenoM2 || draft.construccionM2),
    precio: Boolean(draft.precio || draft.precioM2),
    fotos: draft.photos.length > 0,
    detalles: Boolean(draft.description.trim() || draft.features.length),
    visibilidad: draft.destacado || Boolean(draft.advisorId),
  };

  // Índice de secciones del encabezado fijo: abre la sección y lleva hasta ella.
  const secciones: [number, string, boolean][] = [
    [1, "Básicos", complete.basics],
    [2, "Ubicación", complete.location],
    [3, "Medidas", complete.medidas],
    [4, "Precio", complete.precio],
    [5, "Fotos", complete.fotos],
    [6, "Descripción", complete.detalles],
    [7, "Visibilidad", complete.visibilidad],
  ];
  function irA(n: number) {
    setOpen((s) => (s.has(n) ? s : new Set(s).add(n)));
    window.setTimeout(() => document.getElementById(`sec-${n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  function chooseCategoria(c: Categoria) {
    // Solo sugerimos valores si la propiedad es nueva o aún no tenía pestaña.
    set(initial?.categoria ? { categoria: c } : { categoria: c, ...categoriaDefaults(c) });
  }

  function save(status: PropertyStatus) {
    onSave(buildProperty({ ...draft, status }));
  }

  function addFeature() {
    const v = featureInput.trim();
    if (!v) return;
    set({ features: [...draft.features, v] });
    setFeatureInput("");
  }

  return (
    <div>
      {/* Encabezado con acciones */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-line bg-white/95 p-5 shadow-[0_18px_40px_-26px_rgba(1,31,91,0.4)] backdrop-blur sm:px-6 sm:py-4">
        <div>
          <span className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.75rem] font-medium ${
                isPublished ? "border-brand/30 bg-brand-light text-brand" : "border-line bg-surface text-ink"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isPublished ? "bg-brand" : "bg-ink/40"}`} />
              {isPublished ? "Publicada" : "Borrador"}
            </span>
            {draft.destacado && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2.5 py-0.5 text-[0.75rem] font-semibold text-accent-dark">
                <Star className="h-3 w-3 fill-current" /> TOP
              </span>
            )}
          </span>
          <h1 className="mt-2 font-display text-xl font-bold tracking-tight text-navy sm:text-2xl">
            {initial ? draft.title || "Editar propiedad" : "Nueva propiedad"}
          </h1>
          <p className="mt-1 text-[0.85rem] text-ink">{draftSummary(draft)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border-2 border-line px-4 py-2.5 text-[0.88rem] font-semibold text-navy transition-colors hover:bg-surface"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!saveable}
            onClick={() => save("draft")}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-line bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-navy transition-colors hover:border-brand/40 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPublished ? <Undo2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}
            {isPublished ? "Pasar a borrador" : "Guardar borrador"}
          </button>
          <button
            type="button"
            disabled={!saveable}
            onClick={() => save("published")}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-[0.88rem] font-semibold text-white transition-colors hover:bg-accent-dark disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPublished ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            {saving ? "Guardando…" : isPublished ? "Guardar cambios" : "Publicar"}
          </button>
        </div>
        <nav aria-label="Secciones de la propiedad" className="-mb-1 flex w-full gap-1.5 overflow-x-auto border-t border-line pt-3">
          {secciones.map(([n, label, ok]) => (
            <button
              key={n}
              type="button"
              onClick={() => irA(n)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-2 border-line bg-white px-3 py-1.5 text-[0.8rem] font-semibold text-navy transition-colors hover:border-navy hover:bg-navy hover:text-white"
            >
              <span className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-500" : "bg-line"}`} aria-hidden />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {missing.length > 0 && (
        <p className="mt-4 rounded-lg bg-brand-light px-4 py-2.5 text-[0.82rem] text-brand">
          Datos pendientes para guardar: {missing.join(", ")}.
        </p>
      )}

      <div className="mt-5 grid gap-x-5 gap-y-3 lg:grid-cols-2 lg:items-start">
        <div className="space-y-3">
          {/* 1. Básicos */}
          <AccordionSection title="Básicos" step={1} complete={complete.basics} open={open.has(1)} onToggle={() => toggle(1)}>
            <div className="space-y-5">
              <Field
                label="Título"
                value={draft.title}
                onChange={(v) => set({ title: v })}
                placeholder="Ej.: Lote residencial en Los Venados"
              />
              <div>
                <span className={labelClass}>Pestaña del sitio donde aparece</span>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {CATEGORIAS.map((c) => {
                    const active = draft.categoria === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => chooseCategoria(c.value)}
                        aria-pressed={active}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          active ? "border-brand bg-brand-light" : "border-line bg-white hover:border-brand/40"
                        }`}
                      >
                        <span className="block text-[0.88rem] font-semibold text-navy">{c.label}</span>
                        <span className="mt-0.5 block text-[0.74rem] leading-snug text-ink">{c.tagline}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className={labelClass} htmlFor="pf-tipo">
                  Tipo de inmueble
                </label>
                <Select id="pf-tipo" value={draft.tipo} onChange={(v) => set({ tipo: v as Draft["tipo"] })}>
                  <option value="" disabled>
                    Selecciona un tipo
                  </option>
                  {todosLosTipos(tipos).map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
                <p className="mt-1.5 text-[14px] text-ink">Si el tipo no está en la lista, guarda esta propiedad y agrégalo en Propiedades, Tipos de propiedad.</p>
              </div>
            </div>
          </AccordionSection>

          {/* 2. Ubicación */}
          <AccordionSection title="Ubicación" step={2} complete={complete.location} open={open.has(2)} onToggle={() => toggle(2)}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="pf-estado">
                  Estado
                </label>
                <Select id="pf-estado" value={draft.estado} onChange={(v) => set({ estado: v })}>
                  <option value="" disabled>
                    Selecciona un estado
                  </option>
                  {STATES.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Field label="Ciudad" value={draft.city} onChange={(v) => set({ city: v })} placeholder="Ej.: Tijuana" />
              <Field
                label="Colonia o zona (opcional)"
                value={draft.zona}
                onChange={(v) => set({ zona: v })}
                placeholder="Ej.: Rancho Casián"
              />
              <div>
                <label className={labelClass} htmlFor="pf-mapmode">
                  Mapa en la ficha
                </label>
                <Select
                  id="pf-mapmode"
                  value={draft.mapMode || defaultMapMode(draft.categoria)}
                  onChange={(v) => set({ mapMode: v as "exacto" | "zona" | "oculto" })}
                >
                  <option value="oculto">No mostrar ubicación{draft.categoria === "cesion" ? " (recomendado en cesiones)" : ""}</option>
                  <option value="zona">Ubicación aproximada (círculo, sin dirección)</option>
                  <option value="exacto">Dirección exacta</option>
                </Select>
              </div>
              {(draft.mapMode || defaultMapMode(draft.categoria)) === "zona" && (
                <div>
                  <label className={labelClass} htmlFor="pf-mapradio">
                    Radio de la zona
                  </label>
                  <Select id="pf-mapradio" value={draft.mapRadiusKm} onChange={(v) => set({ mapRadiusKm: v })}>
                    {RADIOS_KM.map((km) => (
                      <option key={km} value={String(km)}>
                        {km} km
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              {(draft.mapMode || defaultMapMode(draft.categoria)) !== "oculto" && (
                <div className="sm:col-span-2">
                  <Field
                    label={
                      (draft.mapMode || defaultMapMode(draft.categoria)) === "zona"
                        ? "Punto de referencia (enlace de Google Maps o coordenadas)"
                        : "Dirección para el mapa (opcional)"
                    }
                    value={draft.mapUrl}
                    onChange={(v) => set({ mapUrl: v })}
                    placeholder={
                      (draft.mapMode || defaultMapMode(draft.categoria)) === "zona"
                        ? "Ej.: 25.7905, -108.9859"
                        : "Si se deja vacío se usa colonia y ciudad"
                    }
                  />
                  {(draft.mapMode || defaultMapMode(draft.categoria)) === "zona" && (
                    <p className="mt-1.5 text-[0.8rem] leading-relaxed text-ink">
                      Este punto nunca se publica. La ficha muestra un círculo del radio elegido, desplazado intencionalmente
                      para que la propiedad quede dentro del área y no en el centro. Si no se indica un punto, se muestra únicamente la ciudad.
                    </p>
                  )}
                </div>
              )}
            </div>
          </AccordionSection>

          {/* 3. Medidas */}
          <AccordionSection title="Medidas" step={3} complete={complete.medidas} open={open.has(3)} onToggle={() => toggle(3)}>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Terreno" type="number" suffix="m²" value={draft.terrenoM2} onChange={(v) => set({ terrenoM2: v })} placeholder="Ej.: 160" />
              {g.construccion && (
                <Field label="Construcción" type="number" suffix="m²" value={draft.construccionM2} onChange={(v) => set({ construccionM2: v })} placeholder="Ej.: 90" />
              )}
              {g.recamaras && (
                <>
                  <Field label={cuartosLabel(draft.tipo).largo} type="number" value={draft.recamaras} onChange={(v) => set({ recamaras: v })} placeholder="Ej.: 3" />
                  <Field label="Baños" value={draft.banos} onChange={(v) => set({ banos: v })} placeholder="Ej.: 2.5" />
                </>
              )}
              {g.construccion && (
                <Field label="Estacionamientos" type="number" value={draft.estacionamientos} onChange={(v) => set({ estacionamientos: v })} placeholder="Ej.: 2" />
              )}
              {g.lotificacion && (
                <>
                  <Field label="Desarrollo" value={draft.desarrollo} onChange={(v) => set({ desarrollo: v })} placeholder="Ej.: Los Venados" />
                  <Field label="Manzana" value={draft.manzana} onChange={(v) => set({ manzana: v })} placeholder="Ej.: 1" />
                  <Field label="Lote" value={draft.lote} onChange={(v) => set({ lote: v })} placeholder="Ej.: 12" />
                </>
              )}
            </div>
          </AccordionSection>

          {/* 4. Precio */}
          <AccordionSection title="Precio y financiamiento" step={4} complete={complete.precio} open={open.has(4)} onToggle={() => toggle(4)}>
            <div className="space-y-5">
              <div>
                <span className={labelClass}>Moneda</span>
                <div className="mt-1.5 inline-flex rounded-lg border-2 border-line bg-surface p-0.5">
                  {(["MXN", "USD"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set({ moneda: m })}
                      aria-pressed={draft.moneda === m}
                      className={`rounded-md px-4 py-1.5 text-[0.85rem] font-semibold ${
                        draft.moneda === m ? "bg-white text-navy shadow-sm" : "text-ink"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field
                  label="Precio total"
                  type="number"
                  suffix={draft.moneda}
                  value={draft.precio}
                  onChange={(v) => set({ precio: v })}
                  placeholder="Ej.: 1450000"
                  hint="Déjalo vacío si se calcula por m²."
                />
                {(g.lotificacion || draft.precioM2) && (
                  <Field
                    label="Precio por m²"
                    type="number"
                    suffix={draft.moneda}
                    value={draft.precioM2}
                    onChange={(v) => set({ precioM2: v })}
                    placeholder="Ej.: 4500"
                    hint="Total = m² del terreno × precio por m²."
                  />
                )}
                {g.descuento && (
                  <>
                    <Field
                      label="Valor estimado de mercado"
                      type="number"
                      suffix={draft.moneda}
                      value={draft.valorEstimado}
                      onChange={(v) => set({ valorEstimado: v })}
                      placeholder="Ej.: 1800000"
                      hint="Se muestra tachado junto al precio."
                    />
                    <Field
                      label="Descuento"
                      type="number"
                      suffix="%"
                      value={draft.descuentoPct}
                      onChange={(v) => set({ descuentoPct: v })}
                      placeholder={sugDesc ? `Calculado: ${sugDesc}` : ""}
                      hint={sugDesc ? "Déjalo vacío para usar el calculado." : undefined}
                    />
                  </>
                )}
              </div>
              <Toggle
                checked={draft.financiamiento}
                onChange={(v) => set({ financiamiento: v })}
                label="Financiamiento directo"
                desc="Muestra la mensualidad en la tarjeta y la calculadora en la ficha."
              />
              {draft.financiamiento && (
                <div className="grid gap-5 sm:grid-cols-3">
                  <Field label="Enganche" type="number" suffix="%" value={draft.enganchePct} onChange={(v) => set({ enganchePct: v })} placeholder="Ej.: 10" />
                  <Field label="Plazo" type="number" suffix="meses" value={draft.plazoMeses} onChange={(v) => set({ plazoMeses: v })} placeholder="Ej.: 120" />
                  <Field
                    label="Plusvalía anual"
                    type="number"
                    suffix="%"
                    value={draft.plusvaliaPct}
                    onChange={(v) => set({ plusvaliaPct: v })}
                    placeholder="Ej.: 8"
                    hint="Se utiliza únicamente en la proyección."
                  />
                </div>
              )}
              <p className="rounded-lg bg-surface px-3.5 py-2.5 text-[0.85rem] text-navy">
                Se mostrará: <strong>{draftSummary(draft)}</strong>
              </p>
            </div>
          </AccordionSection>
        </div>

        <div className="space-y-3">
          {/* 5. Fotos */}
          <AccordionSection title="Fotos" step={5} complete={complete.fotos} open={open.has(5)} onToggle={() => toggle(5)}>
            <PhotoUploader photos={draft.photos} onChange={(photos) => set({ photos })} />
            {draft.photos.length === 0 && (
              <Hint>Sin fotos se muestra una imagen de &quot;Foto en camino&quot;.</Hint>
            )}
          </AccordionSection>

          {/* 6. Detalles */}
          <AccordionSection title="Descripción y extras" step={6} optional complete={complete.detalles} open={open.has(6)} onToggle={() => toggle(6)}>
            <div className="space-y-5">
              {g.cesion && (
                <div>
                  <label className={labelClass} htmlFor="pf-etapa">
                    Etapa legal
                  </label>
                  <Select id="pf-etapa" value={draft.etapaLegal} onChange={(v) => set({ etapaLegal: v })}>
                    <option value="">Sin especificar</option>
                    {ETAPAS_LEGALES.map((e) => (
                      <option key={e} value={e}>
                        {e}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <div>
                <label className={labelClass}>Descripción</label>
                <textarea
                  rows={4}
                  className={`${inputClass} resize-y`}
                  value={draft.description}
                  onChange={(e) => set({ description: e.target.value })}
                  placeholder="Deja una línea en blanco para separar párrafos."
                />
              </div>
              <div>
                <label className={labelClass}>Características (lo que incluye)</label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    className={inputClass.replace("mt-1.5 ", "")}
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addFeature();
                      }
                    }}
                    placeholder="Ej.: Escrituras en orden"
                  />
                  <button
                    type="button"
                    onClick={addFeature}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-line px-3.5 text-[0.85rem] font-semibold text-navy transition-colors hover:border-brand/40"
                  >
                    <Plus className="h-4 w-4" /> Agregar
                  </button>
                </div>
                {draft.features.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {draft.features.map((f, i) => (
                      <li
                        key={`${f}-${i}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[0.8rem] text-navy"
                      >
                        {f}
                        <button
                          type="button"
                          aria-label={`Eliminar ${f}`}
                          onClick={() => set({ features: draft.features.filter((_, j) => j !== i) })}
                          className="text-ink/50 hover:text-red-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <Field
                label="Video (YouTube o Vimeo)"
                type="url"
                value={draft.videoUrl}
                onChange={(v) => set({ videoUrl: v })}
                placeholder="Ej.: https://youtu.be/..."
              />
              <div>
                <label className={labelClass}>Ficha o plano (PDF)</label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-line bg-surface px-4 py-2.5 text-[0.85rem] font-semibold text-navy transition-colors hover:border-brand/40">
                    <FileText className="h-4 w-4 text-brand" />
                    {draft.brochureName ? "Cambiar PDF" : "Subir PDF"}
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        set({ brochureName: file.name });
                        try {
                          const fd = new FormData();
                          fd.set("file", file);
                          const res = await fetch("/api/admin/property-datasheet", { method: "POST", body: fd });
                          if (!res.ok) throw new Error("upload");
                          const { url } = (await res.json()) as { url: string };
                          set({ brochureUrl: url });
                        } catch {
                          set({ brochureName: "", brochureUrl: "" });
                          alert("No se pudo subir el PDF. Debe ser un PDF menor a 4.5MB.");
                        }
                      }}
                    />
                  </label>
                  {draft.brochureName && (
                    <span className="inline-flex items-center gap-1.5 text-[0.82rem] text-ink">
                      {draft.brochureName}
                      <button
                        type="button"
                        aria-label="Eliminar PDF"
                        onClick={() => set({ brochureName: "", brochureUrl: "" })}
                        className="text-ink/50 hover:text-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </AccordionSection>

          {/* 7. Visibilidad y asesor */}
          <AccordionSection title="Visibilidad y asesor" step={7} optional complete={complete.visibilidad} open={open.has(7)} onToggle={() => toggle(7)}>
            <div className="space-y-5">
              <Toggle
                checked={draft.destacado}
                onChange={(v) => set({ destacado: v })}
                label="★ Propiedad TOP"
                desc="Aparece en Propiedades TOP y en el carrusel del inicio."
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="pf-asesor">
                    Asesor asignado
                  </label>
                  <Select id="pf-asesor" value={draft.advisorId} onChange={(v) => set({ advisorId: v })}>
                    <option value="">Equipo Mizar (general)</option>
                    {advisors.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                        {a.phone ? "" : " (sin WhatsApp)"}
                      </option>
                    ))}
                  </Select>
                  <Hint>El botón de WhatsApp de la ficha usa el número de este asesor.</Hint>
                </div>
                <Field
                  label="Orden"
                  type="number"
                  value={draft.sort}
                  onChange={(v) => set({ sort: v })}
                  hint="Menor número aparece primero."
                />
              </div>
            </div>
          </AccordionSection>
        </div>
      </div>
    </div>
  );
}
