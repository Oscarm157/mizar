"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Search, X, SlidersHorizontal } from "lucide-react";

type Owner = { id: string; name: string };

// "canal:X" filtra por el canal de marketing (lib/lead-channel); el resto, por
// el punto de captura.
const SOURCES = [
  { value: "", label: "Todos los orígenes" },
  { value: "form", label: "Formulario" },
  { value: "chat", label: "Asesor IA (chat)" },
  { value: "manual", label: "Captura manual" },
  { value: "canal:TikTok", label: "Canal: TikTok" },
  { value: "canal:Meta", label: "Canal: Meta" },
  { value: "canal:Google Ads", label: "Canal: Google Ads" },
  { value: "canal:Google orgánico", label: "Canal: Google orgánico" },
  { value: "canal:Lona", label: "Canal: Lonas (QR)" },
  { value: "canal:WhatsApp", label: "Canal: WhatsApp" },
  { value: "canal:Directo", label: "Canal: Directo" },
];

const SORTS = [
  { value: "recent", label: "Más recientes" },
  { value: "name", label: "Nombre A–Z" },
  { value: "status", label: "Etapa del pipeline" },
];

const selectCls =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-[13px] text-navy outline-none transition-colors focus:border-brand";

export function LeadFilters({ owners, showOwner }: { owners: Owner[]; showOwner: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [, startTransition] = useTransition();

  const [search, setSearch] = useState(params.get("search") ?? "");
  const [advanced, setAdvanced] = useState(
    Boolean(params.get("owner") || params.get("source") || params.get("sort"))
  );
  const firstRender = useRef(true);

  const owner = params.get("owner") ?? "";
  const source = params.get("source") ?? "";
  const sort = params.get("sort") ?? "recent";

  // Cambia un solo parámetro conservando el resto; vuelve a la página 1.
  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => {
      const qs = next.toString();
      router.replace(qs ? `/admin/leads?${qs}` : "/admin/leads", { scroll: false });
    });
  }

  // Debounce de la búsqueda hacia la URL.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((params.get("search") ?? "") !== search) setParam("search", search);
    }, 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <div className="mt-5 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="group relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink transition-colors group-focus-within:text-brand" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nombre, correo o teléfono…"
            className="h-10 w-full rounded-lg border border-line bg-white pl-10 pr-9 text-[14px] text-navy outline-none transition-colors focus:border-brand"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-ink transition-colors hover:bg-surface hover:text-navy"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <button
          onClick={() => setAdvanced((v) => !v)}
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
            advanced
              ? "border-brand/40 bg-brand-light text-brand"
              : "border-line bg-white text-ink hover:border-brand/40 hover:text-navy"
          }`}
        >
          <SlidersHorizontal className="size-3.5" />
          Filtros
        </button>
      </div>

      {advanced && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 gap-2 pt-0.5 sm:grid-cols-3">
            {showOwner && (
              <select
                aria-label="Responsable"
                value={owner}
                onChange={(e) => setParam("owner", e.target.value)}
                className={selectCls}
              >
                <option value="">Todos los responsables</option>
                {owners.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Origen"
              value={source}
              onChange={(e) => setParam("source", e.target.value)}
              className={selectCls}
            >
              {SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Orden"
              value={sort}
              onChange={(e) => setParam("sort", e.target.value === "recent" ? "" : e.target.value)}
              className={selectCls}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </motion.div>
      )}
    </div>
  );
}
