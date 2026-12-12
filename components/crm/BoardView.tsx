"use client";

import { Fragment, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Inbox, CornerDownRight, List, LayoutGrid } from "lucide-react";
import type { LeadStatus, LeadSource, LeadQualification, UserRole } from "@/lib/schema";
import { canEditLead } from "@/lib/crm-permissions";
import { STATUS_LABELS, STATUS_META, STATUS_ORDER } from "@/lib/crm-status";
import { fmtDate } from "@/lib/crm-format";
import { updateLeadStatus } from "@/app/admin/(panel)/leads/actions";
import { OwnerChip, SourceBadge } from "./status";

export type BoardLead = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  canal?: string;
  status: LeadStatus;
  assignedTo: string | null;
  qualification: LeadQualification | null;
  createdAt: Date | string | null;
};

type Viewer = { id: string; role: UserRole };

function Card({
  lead,
  index,
  ownerName,
  draggable,
  dragging,
  onDragStart,
  onDragEnd,
}: {
  lead: BoardLead;
  index: number;
  ownerName: string | null;
  draggable: boolean;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const reduce = useReducedMotion();
  const interes = lead.qualification?.interes ?? null;
  const presupuesto = lead.qualification?.presupuesto ?? null;

  return (
    <motion.div
      layout
      initial={reduce ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: dragging ? 0.55 : 1, y: 0 }}
      transition={{
        duration: 0.18,
        ease: [0.22, 1, 0.36, 1],
        delay: reduce ? 0 : Math.min(index * 0.025, 0.2),
      }}
      draggable={draggable}
      onDragStart={(e) => {
        (e as unknown as DragEvent).dataTransfer?.setData("text/plain", lead.id);
        if ((e as unknown as DragEvent).dataTransfer) {
          (e as unknown as DragEvent).dataTransfer!.effectAllowed = "move";
        }
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={`group relative rounded-xl border p-3 transition-[border-color,box-shadow] duration-150 ${
        dragging
          ? "border-brand bg-brand-light shadow-card"
          : "border-line bg-white"
      } ${draggable ? "cursor-grab active:cursor-grabbing hover:border-brand/40 hover:shadow-card-sm" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/admin/leads/${lead.id}`}
          draggable={false}
          className="text-[14.5px] font-semibold leading-tight text-navy transition-colors hover:text-brand before:absolute before:inset-0 before:content-['']"
        >
          {lead.name ?? "Sin nombre"}
        </Link>
        <SourceBadge source={lead.source} canal={lead.canal} />
      </div>

      {(lead.email || lead.phone) && (
        <div className="mt-1.5 flex flex-col gap-0.5 text-[13px] leading-tight text-ink">
          {lead.email && <span className="truncate">{lead.email}</span>}
          {lead.phone && <span className="tabular-nums">{lead.phone}</span>}
        </div>
      )}

      {(interes || presupuesto) && (
        <div className="relative z-[1] mt-2.5 flex flex-wrap gap-1.5">
          {interes && (
            <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-[12px] text-ink">
              {interes}
            </span>
          )}
          {presupuesto && (
            <span className="rounded-md border border-brand/30 bg-brand-light px-1.5 py-0.5 text-[12px] font-medium tabular-nums text-brand">
              {presupuesto}
            </span>
          )}
        </div>
      )}

      <div className="relative z-[1] mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
        {ownerName ? (
          <OwnerChip name={ownerName} />
        ) : (
          <span className="text-[12px] text-ink/60">Sin asignar</span>
        )}
        <span className="text-[12px] tabular-nums text-ink/70">{fmtDate(lead.createdAt)}</span>
      </div>
    </motion.div>
  );
}

function Column({
  status,
  leads,
  ownerName,
  canDragCard,
  accepts,
  draggingId,
  closed,
  onDragStartCard,
  onDragEndCard,
  onDropInColumn,
}: {
  status: LeadStatus;
  leads: BoardLead[];
  ownerName: (lead: BoardLead) => string | null;
  canDragCard: (lead: BoardLead) => boolean;
  accepts: boolean;
  draggingId: string | null;
  closed: boolean;
  onDragStartCard: (id: string) => void;
  onDragEndCard: () => void;
  onDropInColumn: (leadId: string, status: LeadStatus) => void;
}) {
  const m = STATUS_META[status];
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        if (!accepts) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (!over) setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!accepts) return;
        const id = e.dataTransfer.getData("text/plain");
        if (id) onDropInColumn(id, status);
      }}
      className={`flex shrink-0 snap-start flex-col ${closed ? "w-[252px]" : "w-[300px]"}`}
    >
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span style={{ background: m.color }} className="size-2 rounded-full" />
          <span className="text-[13.5px] font-semibold tracking-tight text-navy">
            {STATUS_LABELS[status]}
          </span>
        </div>
        <span className="min-w-5 rounded-md border border-line bg-surface px-1.5 py-0.5 text-center text-[12px] font-medium tabular-nums text-ink">
          {leads.length}
        </span>
      </div>

      <div
        className={`flex max-h-[calc(100dvh-238px)] min-h-[140px] flex-1 flex-col gap-2 overflow-y-auto rounded-xl border p-2 transition-colors ${
          over && accepts
            ? "border-brand bg-brand-light/60"
            : accepts
              ? "border-dashed border-brand/40 bg-surface"
              : "border-line bg-surface"
        }`}
      >
        <AnimatePresence initial={false}>
          {leads.map((lead, i) => (
            <Card
              key={lead.id}
              lead={lead}
              index={i}
              ownerName={ownerName(lead)}
              draggable={canDragCard(lead)}
              dragging={draggingId === lead.id}
              onDragStart={() => onDragStartCard(lead.id)}
              onDragEnd={onDragEndCard}
            />
          ))}
        </AnimatePresence>

        {leads.length === 0 &&
          (accepts ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-8 text-center">
              <CornerDownRight className="size-4 text-brand" strokeWidth={1.75} />
              <span className="text-[12.5px] font-medium text-brand">
                Suelta para {STATUS_LABELS[status].toLowerCase()}
              </span>
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 py-8 text-center">
              <Inbox className="size-4 text-ink/40" strokeWidth={1.75} />
              <span className="text-[12.5px] text-ink/60">Sin leads</span>
            </div>
          ))}
      </div>
    </div>
  );
}

export function BoardView({
  leads,
  viewer,
  userMap,
}: {
  leads: BoardLead[];
  viewer: Viewer;
  userMap: Record<string, string>;
}) {
  const [items, setItems] = useState<BoardLead[]>(leads);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  // Último estado bueno por lead para revertir con precisión si la acción falla.
  const prevStatus = useRef<Record<string, LeadStatus>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const pan = useRef({ active: false, startX: 0, startScroll: 0 });

  function onPanStart(e: React.MouseEvent) {
    const el = scrollRef.current;
    if (!el) return;
    if ((e.target as HTMLElement).closest('[draggable="true"], a, button, select, input')) return;
    pan.current = { active: true, startX: e.pageX, startScroll: el.scrollLeft };
    el.style.cursor = "grabbing";
  }
  function onPanMove(e: React.MouseEvent) {
    if (!pan.current.active || !scrollRef.current) return;
    e.preventDefault();
    scrollRef.current.scrollLeft = pan.current.startScroll - (e.pageX - pan.current.startX);
  }
  function onPanEnd() {
    pan.current.active = false;
    if (scrollRef.current) scrollRef.current.style.cursor = "";
  }

  const grouped = useMemo(() => {
    const g: Record<LeadStatus, BoardLead[]> = {
      new: [],
      contacted: [],
      following_up: [],
      proposal: [],
      won: [],
      lost: [],
    };
    for (const l of items) g[l.status].push(l);
    return g;
  }, [items]);

  const ownerName = (lead: BoardLead) => (lead.assignedTo ? userMap[lead.assignedTo] ?? null : null);
  const canDragCard = (lead: BoardLead) => canEditLead(viewer, { assignedTo: lead.assignedTo });
  const draggedLead = draggingId ? items.find((l) => l.id === draggingId) ?? null : null;

  function move(leadId: string, status: LeadStatus) {
    setDraggingId(null);
    const lead = items.find((l) => l.id === leadId);
    if (!lead || lead.status === status) return;
    if (!canDragCard(lead)) return;

    prevStatus.current[leadId] = lead.status;
    setItems((prev) => prev.map((l) => (l.id === leadId ? { ...l, status } : l)));

    startTransition(async () => {
      try {
        await updateLeadStatus(leadId, status);
      } catch {
        const back = prevStatus.current[leadId];
        setItems((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: back } : l)));
      }
    });
  }

  return (
    <main className="container-v py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-brand">
            Comercial
          </p>
          <h1 className="mt-2 flex items-baseline gap-2.5 font-display text-3xl font-semibold tracking-tight text-navy sm:text-4xl">
            Pipeline
            <span className="text-[15px] font-normal tabular-nums text-ink">{items.length}</span>
          </h1>
          <p className="mt-2 text-[0.95rem] text-ink">
            {viewer.role === "viewer"
              ? "Vista de solo lectura del pipeline."
              : "Arrastra un lead a otra columna para cambiar su estado."}
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg border border-line bg-white p-0.5">
          <Link
            href="/admin/leads"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink transition-colors hover:text-navy"
          >
            <List className="size-3.5" strokeWidth={1.75} />
            Lista
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-light px-2.5 py-1.5 text-[13px] font-medium text-brand">
            <LayoutGrid className="size-3.5" strokeWidth={2} />
            Pipeline
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        onMouseDown={onPanStart}
        onMouseMove={onPanMove}
        onMouseUp={onPanEnd}
        onMouseLeave={onPanEnd}
        className="mt-7 -mx-6 cursor-grab overflow-x-auto px-6 pb-3 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        style={{ scrollbarWidth: "none" }}
      >
        <div className="flex snap-x items-start gap-3">
          {STATUS_ORDER.map((status) => {
            const accepts =
              !!draggedLead && draggedLead.status !== status && canDragCard(draggedLead);
            return (
              <Fragment key={status}>
                {status === "won" && (
                  <div className="mx-1.5 flex shrink-0 flex-col items-center gap-2 self-stretch py-1">
                    <div className="w-px flex-1 bg-gradient-to-b from-transparent via-line to-transparent" aria-hidden />
                    <span className="rotate-180 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/50 [writing-mode:vertical-rl]">
                      Cerrados
                    </span>
                    <div className="w-px flex-1 bg-gradient-to-b from-transparent via-line to-transparent" aria-hidden />
                  </div>
                )}
                <Column
                  status={status}
                  closed={status === "won" || status === "lost"}
                  leads={grouped[status]}
                  ownerName={ownerName}
                  canDragCard={canDragCard}
                  accepts={accepts}
                  draggingId={draggingId}
                  onDragStartCard={setDraggingId}
                  onDragEndCard={() => setDraggingId(null)}
                  onDropInColumn={move}
                />
              </Fragment>
            );
          })}
        </div>
      </div>
    </main>
  );
}
