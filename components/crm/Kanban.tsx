"use client";

import Link from "next/link";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Clock, Phone, Search, X } from "lucide-react";
import type { LeadStatus } from "@/lib/schema";
import { STATUS_LABELS, STATUS_META, STATUS_ORDER } from "@/lib/crm-status";
import { assignLead, updateLeadStatus } from "@/app/admin/(panel)/leads/actions";
import { PageHeader } from "./PageShell";
import { NewLeadModal } from "./NewLeadModal";

export type KanbanLead = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: LeadStatus;
  assignedTo: string | null;
  ownerName: string | null;
  busca: string | null;
  presupuesto: string | null;
  resumen: string | null;
  canal: string;
  creado: string;
  cerrado: string | null;
  editable: boolean;
  tarea: { accion: string; nota: string | null; cuando: string; corto: string; estado: "vencida" | "hoy" | "proxima" } | null;
};
type Asesor = { id: string; name: string };
type Cambio = { id: string } & Partial<Pick<KanbanLead, "status" | "assignedTo" | "ownerName">>;
type Aviso = { texto: string; deshacer?: { id: string; a: LeadStatus } };

const cerrada = (s: LeadStatus) => s === "won" || s === "lost";
const plano = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const campo = "h-11 rounded-lg border-2 border-line bg-white text-[16px] text-navy outline-none focus:border-navy lg:text-[14px]";
const boton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 px-3 text-[14px] font-semibold transition-colors";

/** Tarea y fecha límite en un mismo fondo suave: azul si falta, naranja si es hoy, rojo si venció. */
const FONDO = {
  vencida: { caja: "bg-[#fde3e8]", fecha: "font-semibold text-[#b01037]" },
  hoy: { caja: "bg-[#fdebdc]", fecha: "font-semibold text-[#9a3f0b]" },
  otra: { caja: "bg-[#e6ecf7]", fecha: "font-medium text-navy" },
};
const tono = (estado: string) => (estado === "vencida" || estado === "hoy" ? FONDO[estado] : FONDO.otra);

/** En el panel: la tarea completa, con su nota. */
function Tarea({ lead }: { lead: KanbanLead }) {
  const t = lead.tarea;
  if (!t) {
    return cerrada(lead.status) && lead.cerrado ? <>Se cerró el {lead.cerrado}</> : <>Sin tarea programada</>;
  }
  return (
    <span className={`-mx-1.5 block rounded-lg px-1.5 py-1 leading-[22px] ${tono(t.estado).caja}`}>
      <span className="block font-semibold text-navy">Tarea: {t.accion}</span>
      {t.nota && t.nota !== t.accion && <span className="block">{t.nota}</span>}
      <span className={`block ${tono(t.estado).fecha}`}>{t.cuando}</span>
    </span>
  );
}

/**
 * En la tarjeta: la franja siempre va llena. Si la columna es ancha, tarea y fecha caben en un renglón;
 * si es angosta, van en dos. La altura no cambia de una tarjeta a otra.
 */
function Franja({ lead }: { lead: KanbanLead }) {
  // Un lead cerrado muestra su cierre; si le quedó una tarea, se ve en el panel.
  const cerro = cerrada(lead.status);
  const t = cerro ? null : lead.tarea;
  const caja = t ? tono(t.estado).caja : "bg-surface";
  return (
    <span className={`-mx-1.5 mt-1.5 flex h-[52px] flex-col justify-center rounded-lg px-1.5 text-[14px] leading-[22px] @[290px]:h-8 @[290px]:flex-row @[290px]:items-center @[290px]:justify-between @[290px]:gap-2 ${caja}`}>
      {t ? (
        <>
          <span className="min-w-0 truncate font-semibold text-navy">Tarea: {t.accion}</span>
          <span className={`truncate @[290px]:hidden ${tono(t.estado).fecha}`}>{t.cuando}</span>
          <span className={`hidden shrink-0 @[290px]:block ${tono(t.estado).fecha}`}>{t.corto}</span>
        </>
      ) : cerro ? (
        <>
          <span className="font-semibold text-navy">{STATUS_LABELS[lead.status]}</span>
          {lead.cerrado && <span className="truncate">Se cerró el {lead.cerrado}</span>}
        </>
      ) : (
        <span>Sin tarea programada</span>
      )}
    </span>
  );
}

/** Contenido de la tarjeta: bloques de altura fija para que todas midan lo mismo. */
function Tarjeta({ lead }: { lead: KanbanLead }) {
  return (
    <span className="@container block">
      <span className="block truncate text-[15.5px] font-semibold leading-5 text-navy">{lead.name}</span>
      <span className="block h-5 truncate text-[14px] leading-5">{lead.busca ?? "Sin propiedad definida"}</span>
      <Franja lead={lead} />
      <span className="mt-1.5 flex justify-between gap-2 text-[14px] leading-5">
        <span className="shrink-0">Creado el {lead.creado}</span>
        <span className="truncate font-semibold text-navy" title={lead.ownerName ?? undefined}>
          {lead.ownerName?.split(" ")[0] ?? "Sin asignar"}
        </span>
      </span>
    </span>
  );
}

function Panel({
  lead,
  asesores,
  asigna,
  onEtapa,
  onAsigna,
  onCerrar,
}: {
  lead: KanbanLead;
  asesores: Asesor[];
  asigna: boolean;
  onEtapa: (s: LeadStatus) => void;
  onAsigna: (a: Asesor | null) => void;
  onCerrar: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  useEffect(() => {
    cerrar.current = onCerrar;
  });
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") return cerrar.current();
      if (e.key !== "Tab" || !ref.current) return;
      const f = ref.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      const fuera = document.activeElement === ref.current;
      if (e.shiftKey && (fuera || document.activeElement === f[0])) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    };
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = overflow;
      antes?.focus();
    };
  }, []);

  const tel = (lead.phone ?? "").replace(/\D/g, "");
  const wa = tel.length === 10 ? `52${tel}` : tel;
  const opcion = (on: boolean) =>
    `${boton} justify-start ${on ? "text-white" : "border-line bg-white text-navy hover:border-navy"}`;
  const titulo = "mb-2 mt-5 text-[14px] font-semibold text-navy";

  return (
    <div className="fixed inset-0 z-50">
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-navy/45" />
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={lead.name}
        className="absolute inset-x-0 bottom-0 flex max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl bg-white text-[14px] text-ink outline-none lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-[430px] lg:rounded-none"
      >
        <div className="flex items-start gap-3 border-b-2 border-line bg-[#dde4f0] px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="break-words font-display text-[20px] font-semibold leading-tight text-navy">{lead.name}</h2>
            <p className="mt-0.5 break-words">{lead.busca ?? "Sin propiedad definida"}</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className={`${boton} w-11 shrink-0 border-line bg-white px-0 text-navy hover:border-navy`}>
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-4">
          {tel.length >= 10 ? (
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola ${lead.name.split(" ")[0]}, te escribo de Mizar Credit.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${boton} border-[#128C4B] bg-[#128C4B] text-white hover:bg-[#0f7a41]`}
              >
                WhatsApp
              </a>
              <a href={`tel:+${wa}`} className={`${boton} border-line bg-white text-navy hover:border-navy`}>
                <Phone className="size-4" /> Llamar
              </a>
            </div>
          ) : (
            <p>No dejó teléfono.{lead.email ? ` Correo: ${lead.email}` : ""}</p>
          )}

          <div className="mt-4 text-[15px]">
            <Tarea lead={lead} />
          </div>

          <h3 className={titulo}>Etapa</h3>
          {lead.editable ? (
            <div className="grid grid-cols-2 gap-2">
              {STATUS_ORDER.map((s) => {
                const on = s === lead.status;
                const color = STATUS_META[s].color;
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => onEtapa(s)} style={on ? { background: color, borderColor: color } : undefined} className={opcion(on)}>
                    <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: on ? "#fff" : color }} />
                    {STATUS_LABELS[s]}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="flex items-center gap-2 text-navy">
              <span className="size-2.5 rounded-[3px]" style={{ background: STATUS_META[lead.status].color }} />
              {STATUS_LABELS[lead.status]}
            </p>
          )}

          <h3 className={titulo}>Responsable</h3>
          {asigna ? (
            <div className="grid grid-cols-2 gap-2">
              {[...asesores, null].map((a) => {
                const on = (a?.id ?? null) === lead.assignedTo;
                return (
                  <button key={a?.id ?? "nadie"} type="button" aria-pressed={on} onClick={() => onAsigna(a)} className={`${opcion(on)} ${on ? "border-navy bg-navy" : ""}`}>
                    <span className="truncate">{a?.name ?? "Sin asignar"}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-navy">{lead.ownerName ?? "Sin asignar"}</p>
          )}

          {lead.resumen && (
            <>
              <h3 className={titulo}>Qué busca</h3>
              <p className="whitespace-pre-line break-words leading-relaxed">{lead.resumen}</p>
            </>
          )}

          <h3 className={titulo}>Datos</h3>
          <dl className="border-t border-line">
            {[
              ["Presupuesto", lead.presupuesto ?? "Sin definir"],
              ["Llegó por", lead.canal],
              ["Creado el", lead.creado],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line py-2.5">
                <dt>{k}</dt>
                <dd className="min-w-0 break-words text-right font-medium text-navy">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="border-t-2 border-line px-5 py-3.5">
          <Link href={`/admin/leads/${lead.id}`} className={`${boton} w-full border-navy bg-navy text-white hover:bg-[#0a2f7a]`}>
            Abrir ficha completa <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Kanban({
  leads,
  asesores,
  verTodos,
  soloLectura,
  asigna,
  faltan,
}: {
  leads: KanbanLead[];
  asesores: Asesor[];
  /** Ve los leads de todo el equipo (y puede filtrar por responsable). */
  verTodos: boolean;
  soloLectura: boolean;
  asigna: boolean;
  /** Leads más viejos que no caben en el tablero. */
  faltan: number;
}) {
  // Si la acción falla, React regresa solo al estado del servidor.
  const [items, cambia] = useOptimistic(leads, (prev, c: Cambio) => prev.map((l) => (l.id === c.id ? { ...l, ...c } : l)));
  const [, inicia] = useTransition();
  const [texto, setTexto] = useState("");
  const [quien, setQuien] = useState("");
  const [soloVencidas, setSoloVencidas] = useState(false);
  const [abierta, setAbierta] = useState<LeadStatus | null>(null);
  const [movil, setMovil] = useState<LeadStatus>("new");
  const [foco, setFoco] = useState<string | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [arrastre, setArrastre] = useState<{ id: string; ancho: number; sobre: LeadStatus | null } | null>(null);
  const fantasma = useRef<HTMLDivElement>(null);
  const tablero = useRef<HTMLDivElement>(null);
  const pills = useRef<HTMLDivElement>(null);
  const recienSoltado = useRef(false);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(t);
  }, [aviso]);
  // Flechas de las etapas en celular: solo del lado donde queda algo por recorrer.
  const [lados, setLados] = useState({ izq: false, der: true });
  const revisa = () => {
    const el = pills.current;
    if (!el) return;
    const izq = el.scrollLeft > 8;
    const der = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
    setLados((l) => (l.izq === izq && l.der === der ? l : { izq, der }));
  };
  const recorre = (d: 1 | -1) => pills.current?.scrollBy({ left: d * pills.current.clientWidth * 0.7, behavior: "smooth" });
  useEffect(() => {
    if (abierta) tablero.current?.scrollTo({ left: 9999 });
  }, [abierta]);

  const q = plano(texto.trim());
  const base = items.filter(
    (l) =>
      (!quien || (quien === "nadie" ? !l.assignedTo : l.assignedTo === quien)) &&
      (!q || plano(`${l.name} ${l.busca ?? ""} ${l.phone ?? ""} ${l.email ?? ""}`).includes(q))
  );
  const vencidas = base.filter((l) => l.tarea?.estado === "vencida" && !cerrada(l.status));
  const visibles = soloVencidas ? vencidas : base;
  const de = (s: LeadStatus) => visibles.filter((l) => l.status === s);
  // En celular se ve una etapa a la vez: si el filtro la deja vacía, pasa a la primera con resultados.
  const filtro = `${q}|${quien}|${soloVencidas}`;
  const [elegidaCon, setElegidaCon] = useState("||false");
  const etapaMovil =
    filtro !== "||false" && elegidaCon !== filtro && de(movil).length === 0
      ? STATUS_ORDER.find((s) => de(s).length > 0) ?? movil
      : movil;
  const elige = (s: LeadStatus) => {
    setMovil(s);
    setElegidaCon(filtro);
  };
  useEffect(() => {
    const el = pills.current?.querySelector<HTMLElement>(`[data-pill="${etapaMovil}"]`);
    if (el && pills.current) pills.current.scrollTo({ left: el.offsetLeft - (pills.current.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [etapaMovil]);
  const enFoco = foco ? items.find((l) => l.id === foco) : undefined;
  const enMano = arrastre ? items.find((l) => l.id === arrastre.id) : undefined;

  function mueve(id: string, a: LeadStatus, deshaciendo = false) {
    const lead = items.find((l) => l.id === id);
    if (!lead?.editable || lead.status === a) return;
    const antes = lead.status;
    elige(a);
    setAviso(
      deshaciendo
        ? { texto: `${lead.name} regresó a ${STATUS_LABELS[a]}` }
        : { texto: `${lead.name} pasó a ${STATUS_LABELS[a]}`, deshacer: { id, a: antes } }
    );
    inicia(async () => {
      cambia({ id, status: a });
      try {
        await updateLeadStatus(id, a);
      } catch {
        setAviso({ texto: "No se pudo guardar el cambio. Revisa tu conexión e intenta de nuevo." });
      }
    });
  }

  function asignar(id: string, a: Asesor | null) {
    const lead = items.find((l) => l.id === id);
    if (!lead || lead.assignedTo === (a?.id ?? null)) return;
    setAviso({ texto: a ? `${lead.name} ahora es de ${a.name}` : `${lead.name} quedó sin asignar` });
    inicia(async () => {
      cambia({ id, assignedTo: a?.id ?? null, ownerName: a?.name ?? null });
      try {
        await assignLead(id, a?.id ?? null);
      } catch {
        setAviso({ texto: "No se pudo guardar el cambio. Revisa tu conexión e intenta de nuevo." });
      }
    });
  }

  /** Arrastre con mouse. En pantallas táctiles la etapa se cambia desde el panel. */
  function toma(e: React.PointerEvent<HTMLButtonElement>, lead: KanbanLead) {
    if (e.pointerType !== "mouse" || e.button !== 0 || !lead.editable || window.innerWidth < 1024) return;
    const r = e.currentTarget.getBoundingClientRect();
    const [x0, y0] = [e.clientX, e.clientY];
    let activo = false;
    let sobre: LeadStatus | null = null;
    const pinta = (x: number, y: number) => {
      if (fantasma.current) fantasma.current.style.transform = `translate(${x - (x0 - r.left)}px, ${y - (y0 - r.top)}px) rotate(2deg)`;
    };
    const mover = (ev: PointerEvent) => {
      if (!activo && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      ev.preventDefault();
      const col = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-etapa]");
      const nueva = (col?.dataset.etapa as LeadStatus | undefined) ?? null;
      if (!activo || nueva !== sobre) {
        sobre = nueva;
        setArrastre({ id: lead.id, ancho: r.width, sobre });
      }
      activo = true;
      requestAnimationFrame(() => pinta(ev.clientX, ev.clientY));
    };
    const fin = (suelta: boolean) => {
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerup", arriba);
      window.removeEventListener("pointercancel", cancela);
      window.removeEventListener("keydown", escape);
      if (!activo) return;
      // El navegador manda un clic al soltar: no debe abrir el panel.
      recienSoltado.current = true;
      setTimeout(() => (recienSoltado.current = false), 0);
      setArrastre(null);
      if (suelta && sobre) mueve(lead.id, sobre);
    };
    const arriba = () => fin(true);
    const cancela = () => fin(false);
    const escape = (ev: KeyboardEvent) => ev.key === "Escape" && fin(false);
    window.addEventListener("pointermove", mover);
    window.addEventListener("pointerup", arriba);
    window.addEventListener("pointercancel", cancela);
    window.addEventListener("keydown", escape);
  }

  const cols = STATUS_ORDER.map((s) => (cerrada(s) && s !== abierta ? "42px" : `minmax(${abierta ? 190 : 200}px,1fr)`)).join(" ");
  const nombreFiltro = quien && quien !== "nadie" ? asesores.find((a) => a.id === quien)?.name.split(" ")[0] : null;

  return (
    <main className="flex flex-col px-4 pt-4 lg:h-dvh lg:pt-[18px] [&>div:first-child]:mb-3 [&>div:first-child]:min-h-11 [&>div:first-child]:flex-row [&>div:first-child]:items-center [&>div:first-child]:justify-between">
      <PageHeader title="Kanban" actions={!soloLectura && <NewLeadModal />} />

      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        <label className="relative w-full lg:w-[280px]">
          <Search className="absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink" />
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre, propiedad o teléfono" aria-label="Buscar lead" className={`${campo} w-full pl-10 pr-3 placeholder:text-ink`} />
        </label>
        <button
          type="button"
          aria-pressed={soloVencidas}
          onClick={() => setSoloVencidas((v) => !v)}
          className={`${boton} ${soloVencidas ? "border-[#be123c] bg-[#be123c] text-white" : "border-line bg-white text-navy hover:border-navy"}`}
        >
          <Clock className="size-[18px]" />
          <span>
            <span className="hidden lg:inline">Tareas vencidas</span>
            <span className="lg:hidden">Vencidas</span> <span className="tabular-nums">{vencidas.length}</span>
          </span>
        </button>
        {verTodos && (
          <select value={quien} onChange={(e) => setQuien(e.target.value)} aria-label="Responsable" className={`${campo} min-w-0 flex-1 px-2.5 font-semibold lg:flex-none`}>
            <option value="">Todos los asesores</option>
            {asesores.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
            <option value="nadie">Sin asignar</option>
          </select>
        )}
        {faltan > 0 && <p className="text-[14px]">Se muestran los {leads.length} más recientes. Los demás están en Lista.</p>}
      </div>

      {visibles.length === 0 ? (
        <div className="rounded-2xl border-2 border-line bg-white px-5 py-14 text-center text-[16px] font-semibold text-navy">
          <p>
            {items.length === 0
              ? "Aún no hay leads"
              : `${nombreFiltro ? `${nombreFiltro} no tiene leads` : "No hay leads"}${soloVencidas ? " con tareas vencidas" : ""}${q ? " con esa búsqueda" : ""}`}
          </p>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setTexto("");
                setQuien("");
                setSoloVencidas(false);
              }}
              className={`${boton} mt-4 border-line bg-white text-navy hover:border-navy`}
            >
              Quitar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="relative -mx-4 mb-2 shrink-0 lg:hidden">
            <div ref={pills} onScroll={revisa} role="group" aria-label="Etapas" className="relative flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none]">
              {STATUS_ORDER.map((s) => {
                const on = s === etapaMovil;
                return (
                  <button key={s} type="button" data-pill={s} aria-pressed={on} onClick={() => elige(s)} style={on ? { background: STATUS_META[s].color, borderColor: STATUS_META[s].color } : undefined} className={`${boton} shrink-0 !rounded-full px-4 ${on ? "text-white" : "border-line bg-white text-navy"}`}>
                    {STATUS_LABELS[s]} <span className="tabular-nums">{de(s).length}</span>
                  </button>
                );
              })}
            </div>
            {lados.izq && (
              <button type="button" onClick={() => recorre(-1)} aria-label="Ver etapas anteriores" className="absolute inset-y-0 left-0 flex w-14 items-center bg-gradient-to-r from-canvas from-60% to-transparent pl-2 text-navy">
                <ChevronLeft className="size-6" strokeWidth={2.4} />
              </button>
            )}
            {lados.der && (
              <button type="button" onClick={() => recorre(1)} aria-label="Ver más etapas" className="absolute inset-y-0 right-0 flex w-14 items-center justify-end bg-gradient-to-l from-canvas from-60% to-transparent pr-2 text-navy">
                <ChevronRight className="size-6" strokeWidth={2.4} />
              </button>
            )}
          </div>

          <div ref={tablero} style={{ "--cols": cols } as React.CSSProperties} className="lg:grid lg:min-h-0 lg:flex-1 lg:gap-2 lg:overflow-x-auto lg:[grid-template-columns:var(--cols)]">
            {STATUS_ORDER.map((s) => {
              const lista = de(s);
              const color = STATUS_META[s].color;
              const riel = cerrada(s) && s !== abierta;
              const destino = !!enMano && arrastre?.sobre === s && enMano.status !== s;
              return (
                <section key={s} data-etapa={s} aria-label={STATUS_LABELS[s]} className={`${s === etapaMovil ? "" : "hidden"} min-w-0 lg:flex lg:min-h-0 lg:flex-col ${riel ? "lg:pb-4" : ""}`}>
                  {riel ? (
                    <button
                      type="button"
                      onClick={() => setAbierta(s)}
                      aria-label={`Abrir ${STATUS_LABELS[s]}: ${lista.length}`}
                      style={destino ? { background: color, borderColor: color } : undefined}
                      className="hidden flex-1 flex-col overflow-hidden rounded-xl border-2 border-line bg-white transition-colors hover:border-navy lg:flex"
                    >
                      <span style={{ background: color }} className="flex w-full flex-col items-center gap-3 pb-3.5 pt-1 text-[15px] font-semibold text-white">
                      <span style={{ color }} className="grid h-7 w-8 place-items-center rounded-md bg-white">
                        <ChevronsLeft className="size-5" strokeWidth={2.4} />
                      </span>
                      <span className="rotate-180 [writing-mode:vertical-rl]">{STATUS_LABELS[s]}</span>
                      <span className="tabular-nums">{lista.length}</span>
                      </span>
                    </button>
                  ) : (
                    <h2 style={{ background: color }} className={`hidden h-10 shrink-0 items-center gap-2 rounded-xl pl-3.5 text-[15.5px] font-semibold text-white lg:flex ${cerrada(s) ? "pr-1.5" : "pr-3.5"}`}>
                      {STATUS_LABELS[s]}
                      <span className="ml-auto tabular-nums">{lista.length}</span>
                      {cerrada(s) && (
                        <button type="button" onClick={() => setAbierta(null)} aria-label={`Contraer ${STATUS_LABELS[s]}`} title={`Contraer ${STATUS_LABELS[s]}`} style={{ color }} className="grid h-7 w-8 place-items-center rounded-lg bg-white">
                          <ChevronsRight className="size-5" strokeWidth={2.4} />
                        </button>
                      )}
                    </h2>
                  )}
                  <ul
                    style={destino && !riel ? { background: `${color}26` } : undefined}
                    className={`space-y-2 pb-5 pt-1 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:rounded-xl lg:pb-4 lg:pt-2 lg:[scrollbar-width:none] ${riel ? "lg:hidden" : ""}`}
                  >
                    {lista.map((l) => (
                      <li key={l.id}>
                        <button
                          type="button"
                          data-lead={l.id}
                          onPointerDown={(e) => toma(e, l)}
                          onClick={() => !recienSoltado.current && setFoco(l.id)}
                          className={`block w-full select-none rounded-xl border-2 bg-white p-3 text-left text-ink transition-[border-color,box-shadow] hover:border-navy hover:shadow-card-sm ${
                            arrastre?.id === l.id ? "border-dashed border-line opacity-40" : "border-line"
                          } ${l.editable ? "lg:cursor-grab" : ""}`}
                        >
                          <Tarjeta lead={l} />
                        </button>
                      </li>
                    ))}
                    {lista.length === 0 && <li className="rounded-xl border-2 border-dashed border-line px-3 py-7 text-center text-[14px]">{filtro === "||false" ? "Sin leads" : "Ninguno"} en {STATUS_LABELS[s]}{filtro === "||false" ? "" : " con este filtro"}</li>}
                  </ul>
                </section>
              );
            })}
          </div>
        </>
      )}

      {enMano && arrastre && (
        <div ref={fantasma} aria-hidden style={{ width: arrastre.ancho, transform: "translate(-999px,-999px)" }} className="pointer-events-none fixed left-0 top-0 z-50 rounded-xl border-2 border-navy bg-white p-3 text-ink shadow-card-float">
          <Tarjeta lead={enMano} />
        </div>
      )}

      {enFoco && (
        <Panel
          lead={enFoco}
          asesores={asesores}
          asigna={asigna}
          onEtapa={(s) => {
            setFoco(null);
            mueve(enFoco.id, s);
          }}
          onAsigna={(a) => asignar(enFoco.id, a)}
          onCerrar={() => setFoco(null)}
        />
      )}

      <div role="status" className={`pointer-events-none fixed inset-x-4 z-[60] flex justify-center ${enFoco ? "bottom-[calc(88px+env(safe-area-inset-bottom))]" : "bottom-5"}`}>
        {aviso && (
          <div className="pointer-events-auto flex min-h-[52px] items-center gap-3.5 rounded-xl bg-navy py-2 pl-4 pr-2 text-[14px] font-medium text-white shadow-card-float">
            <span className="pr-2">{aviso.texto}</span>
            {aviso.deshacer && (
              <button type="button" onClick={() => aviso.deshacer && mueve(aviso.deshacer.id, aviso.deshacer.a, true)} className="min-h-11 shrink-0 rounded-lg bg-white px-3.5 font-semibold text-navy">
                Deshacer
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
