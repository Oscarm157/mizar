"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Check, ImagePlus, Loader2, Search } from "lucide-react";
import type { Estado } from "@/lib/properties";
import PropTabs from "./PropTabs";
import { saveEstadoAction } from "@/app/admin/propiedades/actions";

// Vitrina de los 32 estados: el equipo decide cuáles se ven en el sitio y qué
// número mostrar (contador manual, puede anunciar inventario aún no publicado).
export default function EstadosManager({
  initial,
  publicadas,
}: {
  initial: Estado[];
  publicadas: Record<string, number>;
}) {
  const [list, setList] = useState(initial);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "on" | "off">("all");
  const [toast, setToast] = useState("");

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(""), 2400);
  };

  const visible = useMemo(() => {
    const n = q.trim().toLowerCase();
    return list.filter(
      (e) =>
        (!n || e.name.toLowerCase().includes(n)) &&
        (filter === "all" || (filter === "on" ? e.active : !e.active))
    );
  }, [list, q, filter]);

  const activos = list.filter((e) => e.active).length;

  function replace(e: Estado) {
    setList((cur) => cur.map((x) => (x.slug === e.slug ? e : x)));
  }

  return (
    <div className="container-v py-8">
      <PropTabs active="estados" />
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">Estados</h1>
          <p className="mt-1 text-[0.85rem] text-ink">
            {activos} de 32 visibles en el sitio. El número que se muestra por estado se captura manualmente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar estado"
              className="w-48 rounded-lg border border-line bg-white py-2 pl-9 pr-3 text-[0.88rem] text-navy outline-none focus:border-brand"
            />
          </label>
          <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
            {(
              [
                ["all", "Todos"],
                ["on", "Visibles"],
                ["off", "Ocultos"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilter(k)}
                className={`rounded-md px-3 py-1.5 text-[0.82rem] font-semibold ${
                  filter === k ? "bg-white text-navy shadow-sm" : "text-ink"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((e) => (
          <EstadoCard
            key={e.slug}
            estado={e}
            publicadas={publicadas[e.slug] ?? 0}
            onSaved={(next) => {
              replace(next);
              flash(`${next.name} guardado`);
            }}
            onError={(m) => flash(m)}
          />
        ))}
      </ul>

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-navy px-5 py-2.5 text-[0.85rem] font-semibold text-white shadow-lg">
          <span className="inline-flex items-center gap-2">
            <Check className="h-4 w-4" />
            {toast}
          </span>
        </div>
      )}
    </div>
  );
}

function EstadoCard({
  estado,
  publicadas,
  onSaved,
  onError,
}: {
  estado: Estado;
  publicadas: number;
  onSaved: (e: Estado) => void;
  onError: (m: string) => void;
}) {
  const [draft, setDraft] = useState(estado);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty =
    draft.contador !== estado.contador || (draft.intro ?? "") !== (estado.intro ?? "") || draft.image !== estado.image;

  function save(next: Estado) {
    start(async () => {
      try {
        await saveEstadoAction(next);
        onSaved(next);
      } catch {
        onError("No se pudo guardar. Intenta de nuevo.");
      }
    });
  }

  async function upload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.set("file", file);
      const res = await fetch("/api/admin/property-photo", { method: "POST", body: fd });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error === "blob-token-missing" ? "Falta configurar el almacenamiento de imágenes." : "No se pudo subir la foto.");
      }
      const next = { ...draft, image: json.url };
      setDraft(next);
      save(next);
    } catch (err) {
      onError(err instanceof Error ? err.message : "No se pudo subir la foto.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <li
      className={`flex flex-col overflow-hidden rounded-xl border bg-white transition-opacity ${
        draft.active ? "border-line" : "border-dashed border-line opacity-75"
      }`}
    >
      <div className="relative aspect-[16/9] bg-navy">
        {draft.image ? (
          <Image src={draft.image} alt="" fill sizes="300px" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0 bg-mizar-gradient" />
        )}
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-white/95 px-2.5 py-1 text-[0.75rem] font-semibold text-navy shadow"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
          {draft.image ? "Cambiar foto" : "Subir foto"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(ev) => {
            const f = ev.target.files?.[0];
            ev.target.value = "";
            if (f) upload(f);
          }}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold text-navy">{draft.name}</p>
          <button
            type="button"
            role="switch"
            aria-checked={draft.active}
            aria-label={`Mostrar ${draft.name} en el sitio`}
            disabled={pending}
            onClick={() => {
              const next = { ...draft, active: !draft.active };
              setDraft(next);
              save(next);
            }}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${draft.active ? "bg-brand" : "bg-ink/20"}`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                draft.active ? "left-[1.375rem]" : "left-0.5"
              }`}
            />
          </button>
        </div>
        <label className="block">
          <span className="text-[0.78rem] font-medium text-ink">Número a mostrar</span>
          <input
            type="number"
            min={0}
            value={draft.contador}
            onChange={(ev) => setDraft({ ...draft, contador: Number(ev.target.value) || 0 })}
            className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-[0.92rem] font-semibold text-navy outline-none focus:border-brand focus:bg-white"
          />
          <span className="mt-1 block text-[0.72rem] text-ink/70">
            {publicadas} {publicadas === 1 ? "publicada" : "publicadas"} hoy en el sitio
            {publicadas !== draft.contador && (
              <button
                type="button"
                onClick={() => setDraft({ ...draft, contador: publicadas })}
                className="ml-1.5 font-semibold text-brand hover:underline"
              >
                usar
              </button>
            )}
          </span>
        </label>
        <label className="block">
          <span className="text-[0.78rem] font-medium text-ink">Texto de la página (opcional)</span>
          <textarea
            rows={2}
            value={draft.intro ?? ""}
            onChange={(ev) => setDraft({ ...draft, intro: ev.target.value })}
            placeholder={`Propiedades en ${draft.name}…`}
            className="mt-1 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-[0.85rem] text-navy outline-none focus:border-brand focus:bg-white"
          />
        </label>
        <button
          type="button"
          disabled={!dirty || pending}
          onClick={() => save(draft)}
          className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand py-2 text-[0.85rem] font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Guardar
        </button>
      </div>
    </li>
  );
}
