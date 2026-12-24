"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ChevronDown, Check, Loader2 } from "lucide-react";
import type { LeadStatus } from "@/lib/schema";
import { STATUS_LABELS, STATUS_META, STATUS_ORDER } from "@/lib/crm-status";
import { updateLeadStatus } from "@/app/admin/(panel)/leads/actions";

export function StatusControl({
  leadId,
  status,
  editable = true,
}: {
  leadId: string;
  status: LeadStatus;
  editable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(status);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  const [prevProp, setPrevProp] = useState(status);
  if (status !== prevProp) {
    setPrevProp(status);
    setCurrent(status);
  }

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const m = STATUS_META[current] ?? STATUS_META.new;

  if (!editable) {
    return (
      <span
        style={{ color: m.color, background: m.bg }}
        className="inline-flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold sm:w-[180px]"
      >
        <span style={{ background: m.color }} className="size-1.5 shrink-0 rounded-full" />
        {STATUS_LABELS[current]}
      </span>
    );
  }

  function choose(s: LeadStatus) {
    setOpen(false);
    if (s === current) return;
    setCurrent(s);
    start(() => updateLeadStatus(leadId, s));
  }

  return (
    <div ref={ref} className="relative w-full sm:w-[180px]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Cambiar estado"
        style={{ color: m.color, background: m.bg }}
        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold outline-none transition-opacity hover:opacity-90"
      >
        {pending ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin" strokeWidth={2} />
        ) : (
          <span style={{ background: m.color }} className="size-1.5 shrink-0 rounded-full" />
        )}
        {STATUS_LABELS[current]}
        <ChevronDown className="ml-auto size-3.5 opacity-60" strokeWidth={2} />
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-1 w-full min-w-[180px] rounded-lg border-2 border-line bg-white p-1 shadow-card">
          {STATUS_ORDER.map((s) => {
            const sm = STATUS_META[s];
            return (
              <button
                key={s}
                type="button"
                onClick={() => choose(s)}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] text-navy transition-colors hover:bg-surface"
              >
                <span style={{ background: sm.color }} className="size-1.5 shrink-0 rounded-full" />
                {STATUS_LABELS[s]}
                {s === current && <Check className="ml-auto size-3.5 text-brand" strokeWidth={2.2} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
