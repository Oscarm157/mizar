"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Check, Loader2, UserCircle2 } from "lucide-react";
import type { UserRole } from "@/lib/schema";
import { canEditAnyLead } from "@/lib/crm-permissions";
import { assignLead } from "@/app/admin/(panel)/leads/actions";

type U = { id: string; name: string };

export function OwnerControl({
  leadId,
  assignedTo,
  users,
  viewerRole,
  ownerName,
}: {
  leadId: string;
  assignedTo: string | null;
  users: U[];
  viewerRole: UserRole;
  ownerName: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(assignedTo);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  // Si el server manda otro valor (p. ej. tras revalidar), se adopta sin effect.
  const [prevProp, setPrevProp] = useState(assignedTo);
  if (assignedTo !== prevProp) {
    setPrevProp(assignedTo);
    setCurrent(assignedTo);
  }

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  // Solo el admin reasigna. El resto ve el responsable como texto plano.
  if (!canEditAnyLead(viewerRole)) {
    return (
      <span className="inline-flex w-full items-center gap-2 rounded-lg border-2 border-line bg-surface px-3 py-2 text-[13px] text-navy sm:w-[180px]">
        <UserCircle2 className="size-3.5 shrink-0 text-ink" strokeWidth={1.75} />
        <span className="truncate">{ownerName ?? "Sin asignar"}</span>
      </span>
    );
  }

  const currentName = current ? users.find((u) => u.id === current)?.name ?? ownerName : null;

  function choose(userId: string | null) {
    setOpen(false);
    if (userId === current) return;
    setCurrent(userId);
    start(() => assignLead(leadId, userId));
  }

  return (
    <div ref={ref} className="relative w-full sm:w-[180px]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Asignar responsable"
        className="flex w-full items-center gap-2 rounded-lg border-2 border-line bg-white px-3 py-2 text-[13px] text-navy outline-none transition-colors hover:border-brand/40"
      >
        {pending ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-ink" strokeWidth={2} />
        ) : (
          <UserCircle2 className="size-3.5 shrink-0 text-ink" strokeWidth={1.75} />
        )}
        <span className="truncate">{currentName ?? "Sin asignar"}</span>
        <ChevronDown className="ml-auto size-3.5 opacity-60" strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-1 max-h-[280px] w-full min-w-[180px] overflow-y-auto rounded-lg border-2 border-line bg-white p-1 shadow-card">
          <button
            type="button"
            onClick={() => choose(null)}
            className="flex w-full items-center rounded-md px-2.5 py-1.5 text-[13px] text-ink transition-colors hover:bg-surface"
          >
            Sin asignar
            {current === null && <Check className="ml-auto size-3.5 text-brand" strokeWidth={2.2} />}
          </button>
          {users.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => choose(u.id)}
              className="flex w-full items-center rounded-md px-2.5 py-1.5 text-[13px] text-navy transition-colors hover:bg-surface"
            >
              <span className="truncate">{u.name}</span>
              {u.id === current && <Check className="ml-auto size-3.5 text-brand" strokeWidth={2.2} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
