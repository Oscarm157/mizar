import {
  Sparkles,
  Phone,
  Clock,
  FileText,
  CircleCheck,
  CircleX,
  type LucideIcon,
} from "lucide-react";
import type { LeadStatus, LeadSource } from "@/lib/schema";
import { STATUS_LABELS, STATUS_META } from "@/lib/crm-status";

// Resuelve el ícono de status (la fuente única lo guarda como nombre de string
// para mantener crm-status server-safe, sin JSX).
const STATUS_ICONS: Record<string, LucideIcon> = {
  Sparkles,
  Phone,
  Clock,
  FileText,
  CircleCheck,
  CircleX,
};

export function statusIcon(name: string): LucideIcon {
  return STATUS_ICONS[name] ?? Sparkles;
}

export function initials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function StatusBadge({ status }: { status: LeadStatus }) {
  const m = STATUS_META[status] ?? STATUS_META.new;
  return (
    <span
      style={{ color: m.color, background: m.bg }}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold"
    >
      <span style={{ background: m.color }} className="size-1.5 rounded-full" />
      {STATUS_LABELS[status]}
    </span>
  );
}

const SOURCE_LABELS: Record<LeadSource, string> = {
  form: "Formulario",
  chat: "Asesor IA",
  manual: "Manual",
};

/** Badge de origen. `canal` (TikTok, Meta, Lona 07...) sale de lib/lead-channel. */
export function SourceBadge({ source, canal }: { source: LeadSource; canal?: string }) {
  const isForm = source === "form" || source === "chat";
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium ${
        isForm ? "bg-brand-light text-brand" : "border border-line bg-surface text-ink"
      }`}
    >
      <span className={`size-1 rounded-full ${isForm ? "bg-brand" : "bg-ink/50"}`} />
      {SOURCE_LABELS[source]}
      {canal && canal !== "Manual" && canal !== SOURCE_LABELS[source] && (
        <span className="font-semibold">· {canal}</span>
      )}
    </span>
  );
}

export function OwnerChip({ name }: { name: string; id?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-navy text-[9px] font-semibold text-white">
        {initials(name)}
      </span>
      <span className="text-[12.5px] text-ink">{name}</span>
    </span>
  );
}
