"use client";

// Catálogo con buscador al estilo de un portal inmobiliario: todo el
// inventario en un solo lugar, filtros a la izquierda (cajón en celular),
// búsqueda por texto, orden y chips de filtros activos. El estado vive en la
// URL para que los enlaces (?cat=terreno&estado=jalisco) y el botón atrás
// funcionen, y para que el buscador del inicio aterrice ya filtrado.

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, MapPinned, Search, SlidersHorizontal, X } from "lucide-react";
import PropertyCard from "./PropertyCard";
import { OrdenToggle, sortEstados, type OrdenEstados } from "./EstadosOrden";
import {
  categoriaInfo,
  nombreTipo,
  claseTipo,
  todosLosTipos,
  totalPrice,
  type Categoria,
  type Property,
} from "@/components/propiedades/data";
import { stateName } from "@/lib/mexicoStates";
import { openLead } from "@/lib/ui-events";

// Para comparar precios en dólares y en pesos en los mismos rangos. Es solo
// para filtrar; la ficha siempre muestra el precio en su moneda original.
const USD_MXN = 18;

const PRECIOS = [
  { id: "1", label: "Hasta $1 millón", min: 0, max: 1_000_000 },
  { id: "3", label: "$1 a $3 millones", min: 1_000_000, max: 3_000_000 },
  { id: "6", label: "$3 a $6 millones", min: 3_000_000, max: 6_000_000 },
  { id: "10", label: "$6 a $10 millones", min: 6_000_000, max: 10_000_000 },
  { id: "mas", label: "Más de $10 millones", min: 10_000_000, max: Number.POSITIVE_INFINITY },
];

const RECAMARAS = [1, 2, 3, 4];

const EXTRAS = [
  { id: "fin", label: "Con financiamiento directo", test: (p: Property) => p.financiamiento },
  { id: "desc", label: "Con descuento", test: (p: Property) => Boolean(p.descuentoPct) },
];

// "Qué buscas": las mismas opciones del menú Inventario de propiedades.
// Se suman entre sí (marcar dos muestra las de una u otra).
const BUSCAS: { id: string; label: string; tip?: string; test: (p: Property) => boolean }[] = [
  {
    id: "top",
    label: "Propiedades TOP",
    tip: "Lo mejor del inventario: las oportunidades de inversión que nuestro equipo considera más atractivas hoy.",
    test: (p) => p.destacado,
  },
  { id: "entrega-inmediata", label: "Entregas inmediatas", test: (p) => p.categoria === "entrega-inmediata" },
  {
    id: "terrenos",
    label: "Terrenos",
    test: (p) =>
      p.categoria === "terreno" || p.categoria === "desarrollo" || claseTipo(p.tipo) === "suelo",
  },
  { id: "cesion", label: "Cesiones de derechos", test: (p) => p.categoria === "cesion" },
];
const buscaTest = (id: string) => BUSCAS.find((b) => b.id === id)?.test ?? ((p: Property) => p.categoria === id);
const buscaLabel = (id: string) => BUSCAS.find((b) => b.id === id)?.label ?? categoriaInfo[id as Categoria]?.label ?? id;

const ORDENES = [
  { id: "recomendadas", label: "Recomendadas" },
  { id: "precio-asc", label: "Menor precio" },
  { id: "precio-desc", label: "Mayor precio" },
  { id: "descuento", label: "Mayor descuento" },
  { id: "m2", label: "Más metros" },
];

/** Tipos de inmueble en los que tiene sentido filtrar por recámaras. */
const conRecamaras = (t: string) => claseTipo(t) === "vivienda";

// Para quien busca, lote, terreno y macrolote son lo mismo: una sola casilla.
const tipoGrupo = (t: string) => (["lote", "macrolote"].includes(t) ? "terreno" : t);

const PAGE = 12;

function priceMxn(p: Property): number | undefined {
  const t = totalPrice(p);
  if (t == null) return undefined;
  return p.moneda === "USD" ? t * USD_MXN : t;
}

function normalize(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function haystack(p: Property): string {
  return normalize(
    [p.title, p.city, p.zona, p.desarrollo, stateName(p.estado), nombreTipo(p), categoriaInfo[p.categoria]?.label]
      .filter(Boolean)
      .join(" ")
  );
}

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Catalogo(props: { items: Property[]; lockedCategoria?: Categoria; presetCat?: string }) {
  return (
    <Suspense fallback={<Grid items={props.items.slice(0, PAGE)} />}>
      <CatalogoInner {...props} />
    </Suspense>
  );
}

function CatalogoInner({
  items,
  lockedCategoria,
  presetCat,
}: {
  items: Property[];
  lockedCategoria?: Categoria;
  presetCat?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  // En las páginas de categoría (/cesiones, /top…) la casilla de esa categoría
  // llega marcada. "todo" en la URL significa que el visitante la desmarcó.
  const cats = lockedCategoria
    ? [lockedCategoria]
    : params.has("cat")
      ? list(params.get("cat")).filter((c) => c !== "todo")
      : presetCat
        ? [presetCat]
        : [];
  const setCats = (next: string[]) => update({ cat: next.length ? next : presetCat ? "todo" : null });
  const tipos = list(params.get("tipo"));
  const estados = list(params.get("estado"));
  const precios = list(params.get("precio"));
  const rec = Number(params.get("rec") ?? 0) || 0;
  const extras = list(params.get("extra"));
  const orden = params.get("orden") ?? "recomendadas";
  const qParam = params.get("q") ?? "";

  // La búsqueda se escribe en local y se pasa a la URL con un respiro, para
  // no reescribir la URL en cada tecla.
  const [q, setQ] = useState(qParam);
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
  const [todosEstados, setTodosEstados] = useState(false);
  const [ordenEstados, setOrdenEstados] = useState<OrdenEstados>("propiedades");

  function update(changes: Record<string, string | string[] | number | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      const val = Array.isArray(v) ? v.join(",") : v == null || v === 0 ? "" : String(v);
      if (val) next.set(k, val);
      else next.delete(k);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    setShown(PAGE);
  }

  useEffect(() => {
    if (q === qParam) return;
    const t = setTimeout(() => update({ q: q.trim() || null }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Conteos sobre el inventario completo de la página, para que cada opción
  // diga cuántas hay antes de marcarla.
  const counts = useMemo(() => {
    const c = { cat: {} as Record<string, number>, tipo: {} as Record<string, number>, estado: {} as Record<string, number> };
    for (const p of items) {
      c.cat[p.categoria] = (c.cat[p.categoria] ?? 0) + 1;
      c.tipo[tipoGrupo(p.tipo)] = (c.tipo[tipoGrupo(p.tipo)] ?? 0) + 1;
      c.estado[p.estado] = (c.estado[p.estado] ?? 0) + 1;
    }
    return c;
  }, [items]);

  const estadosDisponibles = useMemo(
    () =>
      sortEstados(
        Object.entries(counts.estado).map(([slug, n]) => ({ slug, n, contador: n, name: stateName(slug) })),
        ordenEstados
      ),
    [counts, ordenEstados]
  );
  const propios = [...new Map(items.filter((p) => p.tipoNombre).map((p) => [p.tipo, { value: p.tipo, label: p.tipoNombre! }])).values()];
  const tiposDisponibles = todosLosTipos(propios).filter((t) => counts.tipo[t.value]);
  const tipoGrupoLabel = (t: string) => (t === "terreno" ? "Terrenos y lotes" : nombreTipo({ tipo: t, tipoNombre: propios.find((x) => x.value === t)?.label }));
  const buscasDisponibles = BUSCAS.map((b) => ({ ...b, n: items.filter(b.test).length })).filter((b) => b.n);
  const hayRecamaras = items.some((p) => p.recamaras);

  const results = useMemo(() => {
    const needle = normalize(qParam.trim());
    const out = items.filter((p) => {
      if (cats.length && !cats.some((c) => buscaTest(c)(p))) return false;
      if (tipos.length && !tipos.map(tipoGrupo).includes(tipoGrupo(p.tipo))) return false;
      if (estados.length && !estados.includes(p.estado)) return false;
      if (rec && (p.recamaras ?? 0) < rec) return false;
      if (precios.length) {
        const v = priceMxn(p);
        if (v == null) return false;
        if (!PRECIOS.some((b) => precios.includes(b.id) && v >= b.min && v < b.max)) return false;
      }
      for (const e of EXTRAS) if (extras.includes(e.id) && !e.test(p)) return false;
      if (needle && !needle.split(/\s+/).every((w) => haystack(p).includes(w))) return false;
      return true;
    });
    const price = (p: Property) => priceMxn(p);
    switch (orden) {
      case "precio-asc":
        return out.sort((a, b) => (price(a) ?? Infinity) - (price(b) ?? Infinity));
      case "precio-desc":
        return out.sort((a, b) => (price(b) ?? -1) - (price(a) ?? -1));
      case "descuento":
        return out.sort((a, b) => (b.descuentoPct ?? 0) - (a.descuentoPct ?? 0));
      case "m2":
        return out.sort((a, b) => (b.terrenoM2 ?? b.construccionM2 ?? 0) - (a.terrenoM2 ?? a.construccionM2 ?? 0));
      default:
        return out.sort((a, b) => Number(b.destacado) - Number(a.destacado));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, params]);

  const chips: { label: string; remove: () => void }[] = [
    ...(lockedCategoria ? [] : cats).map((c) => ({
      label: buscaLabel(c),
      remove: () => setCats(toggle(cats, c)),
    })),
    ...tipos.map((t) => ({ label: tipoGrupoLabel(t), remove: () => update({ tipo: toggle(tipos, t) }) })),
    ...estados.map((e) => ({ label: stateName(e), remove: () => update({ estado: toggle(estados, e) }) })),
    ...precios.map((id) => ({
      label: PRECIOS.find((b) => b.id === id)?.label ?? id,
      remove: () => update({ precio: toggle(precios, id) }),
    })),
    ...(rec ? [{ label: `${rec}+ recámaras`, remove: () => update({ rec: null }) }] : []),
    ...extras.map((id) => ({
      label: EXTRAS.find((e) => e.id === id)?.label ?? id,
      remove: () => update({ extra: toggle(extras, id) }),
    })),
    ...(qParam ? [{ label: `“${qParam}”`, remove: () => (setQ(""), update({ q: null })) }] : []),
  ];

  function clearAll() {
    setQ("");
    update({ cat: null, tipo: null, estado: null, precio: null, rec: null, extra: null, q: null });
  }

  const groups = (
    <div>
      {!lockedCategoria && buscasDisponibles.length > 1 && (
        <Group title="Qué buscas" active={cats.length}>
          {buscasDisponibles.map((b) => (
            <CheckRow
              key={b.id}
              label={b.label}
              tip={b.tip}
              count={b.n}
              checked={cats.includes(b.id)}
              onChange={() => setCats(toggle(cats, b.id))}
            />
          ))}
        </Group>
      )}
      {tiposDisponibles.length > 1 && (
        <Group title="Tipo de inmueble" active={tipos.length + (rec ? 1 : 0)}>
          {tiposDisponibles.map((t) => (
            <CheckRow
              key={t.value}
              label={tipoGrupoLabel(t.value)}
              count={counts.tipo[t.value]}
              checked={tipos.includes(t.value)}
              onChange={() => {
                const next = toggle(tipos, t.value);
                // Recámaras solo aplica a residencia, casa o departamento: si ya no hay ninguno, se quita.
                update({ tipo: next, ...(next.some(conRecamaras) ? {} : { rec: null }) });
              }}
            />
          ))}
          {hayRecamaras && tipos.some(conRecamaras) && (
            <div className="mx-2 mt-2 rounded-lg border border-line bg-surface p-2.5">
              <p className="mb-2 text-[0.82rem] font-semibold text-navy">Recámaras (mínimo)</p>
              <div className="flex gap-2">
                {RECAMARAS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => update({ rec: rec === n ? null : n })}
                    aria-pressed={rec === n}
                    className={`h-9 flex-1 rounded-lg border text-[0.88rem] font-semibold transition-colors ${
                      rec === n ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/40"
                    }`}
                  >
                    {n}+
                  </button>
                ))}
              </div>
            </div>
          )}
        </Group>
      )}
      <Group title="Precio" active={precios.length} defaultOpen={false}>
        {PRECIOS.map((b) => (
          <CheckRow
            key={b.id}
            label={b.label}
            checked={precios.includes(b.id)}
            onChange={() => update({ precio: toggle(precios, b.id) })}
          />
        ))}
        <p className="mt-1 px-2 text-[0.75rem] leading-snug text-ink/70">En pesos (dólares a ${USD_MXN}).</p>
      </Group>
      {estadosDisponibles.length > 1 && (
        <Group title="Estado" active={estados.length}>
          {estadosDisponibles.length > 3 && (
            <div className="mb-1 px-2">
              <OrdenToggle compact value={ordenEstados} onChange={setOrdenEstados} />
            </div>
          )}
          {(todosEstados ? estadosDisponibles : estadosDisponibles.filter((e, i) => i < 6 || estados.includes(e.slug))).map((e) => (
            <CheckRow
              key={e.slug}
              label={e.name}
              count={e.n}
              checked={estados.includes(e.slug)}
              onChange={() => update({ estado: toggle(estados, e.slug) })}
            />
          ))}
          {estadosDisponibles.length > 6 && (
            <button
              type="button"
              onClick={() => setTodosEstados((v) => !v)}
              className="mt-0.5 px-2 py-1 text-[0.85rem] font-semibold text-accent"
            >
              {todosEstados ? "Ver menos" : `Ver los ${estadosDisponibles.length} estados`}
            </button>
          )}
        </Group>
      )}
      <Group title="Opciones" active={extras.length} defaultOpen={false}>
        {EXTRAS.filter((e) => items.some(e.test)).map((e) => (
          <CheckRow
            key={e.id}
            label={e.label}
            checked={extras.includes(e.id)}
            onChange={() => update({ extra: toggle(extras, e.id) })}
          />
        ))}
      </Group>
    </div>
  );

  const activeCount = chips.length;

  return (
    <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-10">
      {/* Filtros en escritorio: riel fijo con scroll propio */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 flex max-h-[calc(100vh-7rem)] flex-col overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <p className="font-display text-[1.05rem] font-bold text-navy">Filtros</p>
            {activeCount > 0 && (
              <button type="button" onClick={clearAll} className="text-[0.85rem] font-semibold text-accent hover:underline">
                Limpiar
              </button>
            )}
          </div>
          <div className="overflow-y-auto px-3 py-1">{groups}</div>
        </div>
      </aside>

      <div>
        {/* Búsqueda + orden */}
        <div className="flex items-center gap-2 sm:gap-3">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Buscar</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-ink/60" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ciudad o estado"
              className="h-12 w-full rounded-xl border border-line bg-white pl-11 pr-4 text-[1rem] text-navy placeholder:text-ink/60 focus:border-navy/40 focus:outline-none focus:ring-2 focus:ring-navy/10"
            />
          </label>
          <div className="lg:hidden">
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-line bg-white px-3.5 text-[0.95rem] font-semibold text-navy"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
              {activeCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[0.72rem] font-bold text-white">
                  {activeCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Orden rápido: pastillas a la vista en vez de un menú. */}
        <div className="no-scrollbar -mx-5 mt-3 flex items-center gap-1.5 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="group" aria-label="Ordenar">
          <span className="shrink-0 text-[0.82rem] text-ink">Ordenar</span>
          {ORDENES.filter((o) => o.id !== "descuento" || items.some((p) => p.descuentoPct)).map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={orden === o.id}
              onClick={() => update({ orden: o.id === "recomendadas" ? null : o.id })}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[0.82rem] font-semibold transition-colors ${
                orden === o.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="mr-1 text-[0.95rem] font-semibold text-navy">
            {results.length} {results.length === 1 ? "propiedad" : "propiedades"}
          </p>
          {chips.map((c, i) => (
            <button
              key={`${c.label}-${i}`}
              type="button"
              onClick={c.remove}
              className="inline-flex items-center gap-1.5 rounded-full bg-navy/[0.06] px-3 py-1.5 text-[0.85rem] font-medium text-navy hover:bg-navy/10"
            >
              {c.label}
              <X className="h-3.5 w-3.5 text-navy/60" />
              <span className="sr-only">Eliminar filtro</span>
            </button>
          ))}
          {activeCount > 1 && (
            <button type="button" onClick={clearAll} className="text-[0.85rem] font-semibold text-accent hover:underline">
              Limpiar todo
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-line bg-surface px-6 py-14 text-center">
            <MapPinned className="h-8 w-8 text-navy/50" />
            <p className="mt-3 text-[1.1rem] font-semibold text-navy">No hay propiedades con esos filtros.</p>
            <p className="mx-auto mt-1.5 max-w-sm text-ink">
              Parte del inventario aún no está publicado. Indícanos qué buscas y te enviaremos opciones.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                className="btn-accent"
                onClick={() => openLead({ title: "Aviso de nuevas opciones", mensaje: describe(chips) })}
              >
                Recibir aviso
              </button>
              <button type="button" className="btn-outline" onClick={clearAll}>
                Eliminar filtros
              </button>
            </div>
          </div>
        ) : (
          <>
            <Grid items={results.slice(0, shown)} />
            {results.length > shown && (
              <div className="mt-8 flex justify-center">
                <button type="button" className="btn-outline" onClick={() => setShown((n) => n + PAGE)}>
                  Ver más propiedades ({results.length - shown})
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cajón de filtros en celular */}
      <AnimatePresence>
        {drawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Filtros"
          >
            <div className="absolute inset-0 bg-navy/40" onClick={() => setDrawer(false)} />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "tween", duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <p className="font-display text-[1.15rem] font-bold text-navy">Filtros</p>
                <div className="flex items-center gap-3">
                  {activeCount > 0 && (
                    <button type="button" onClick={clearAll} className="text-[0.9rem] font-semibold text-accent">
                      Limpiar
                    </button>
                  )}
                  <button type="button" onClick={() => setDrawer(false)} aria-label="Cerrar" className="rounded-full p-1.5 text-ink">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="overflow-y-auto px-3 pb-4">{groups}</div>
              <div className="border-t border-line p-4">
                <button type="button" onClick={() => setDrawer(false)} className="btn-accent w-full justify-center">
                  Ver {results.length} {results.length === 1 ? "propiedad" : "propiedades"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function describe(chips: { label: string }[]): string | undefined {
  return chips.length ? `Busco: ${chips.map((c) => c.label).join(", ")}` : undefined;
}

function Grid({ items }: { items: Property[] }) {
  return (
    <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p, i) => (
        <PropertyCard key={p.id} p={p} priority={i < 2} />
      ))}
    </div>
  );
}

// Sección colapsable del panel. Cerrada muestra cuántos filtros tiene activos.
function Group({
  title,
  defaultOpen = true,
  active = 0,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  active?: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen || active > 0);
  return (
    <div className="border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-2 py-3 text-left"
      >
        <span className="text-[0.95rem] font-semibold text-navy">{title}</span>
        <span className="flex items-center gap-2">
          {active > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-navy px-1.5 text-[0.72rem] font-semibold text-white">
              {active}
            </span>
          )}
          <ChevronDown className={`h-4 w-4 text-navy transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && <div className="pb-3">{children}</div>}
    </div>
  );
}

function CheckRow({
  label,
  tip,
  count,
  checked,
  onChange,
}: {
  label: string;
  /** Explicación corta que aparece al pasar el cursor o enfocar el ícono de información. */
  tip?: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="group/tip relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[0.92rem] text-navy hover:bg-surface">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-[1.05rem] w-[1.05rem] shrink-0 rounded accent-navy"
      />
      <span className="flex flex-1 items-center gap-1.5">
        {label}
        {tip && (
          <span className="inline-flex">
            <button
              type="button"
              aria-label={`Qué es ${label}: ${tip}`}
              onClick={(e) => e.preventDefault()}
              className="flex h-5 w-5 cursor-help items-center justify-center rounded-full border border-navy/40 text-[0.7rem] font-bold leading-none text-navy"
            >
              i
            </button>
            <span
              role="tooltip"
              className="pointer-events-none absolute inset-x-0 top-full z-20 mt-1 hidden rounded-xl bg-navy px-3 py-2 text-[0.8rem] font-medium leading-snug text-white shadow-card-float group-focus-within/tip:block group-hover/tip:block"
            >
              {tip}
            </span>
          </span>
        )}
      </span>
      {count != null && <span className="text-[0.82rem] tabular-nums text-ink/70">{count}</span>}
    </label>
  );
}
