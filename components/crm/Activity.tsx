"use client";

import { useRef, useState, useTransition, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import {
  Plus,
  Pencil,
  Flag,
  UserCheck,
  MessageSquare,
  Paperclip,
  Circle,
  Send,
  Loader2,
  Check,
  CheckCircle2,
  CalendarClock,
  Phone,
  Mail,
  FileText,
  RefreshCw,
  Users,
  MapPin,
  ListChecks,
  type LucideIcon,
} from "lucide-react";
import { fmtDate, fmtDateTime, mxClock, mxDayKey, mxInputValue } from "@/lib/crm-format";
import {
  ACTIVITY_TYPE_LABELS,
  ACTIVITY_TYPE_DONE_LABELS,
  ACTIVITY_TYPE_ORDER,
  dueState,
  type DueState,
} from "@/lib/crm-status";
import type { ActivityType } from "@/lib/schema";
import { initials } from "./status";

type Comment = {
  id: string;
  body: string;
  createdAt: Date | string | null;
  authorName: string | null;
};
type Event = {
  id: string;
  kind: string;
  detail: string;
  createdAt: Date | string | null;
  authorName: string | null;
};
type ActivityRow = {
  id: string;
  type: ActivityType;
  note: string | null;
  dueAt: Date | string | null;
  completedAt: Date | string | null;
  createdAt: Date | string | null;
  authorName: string | null;
};

type Item = {
  id: string;
  kind: string;
  detail: string;
  createdAt: Date | string | null;
  authorName: string | null;
  isNote: boolean;
  isActivity: boolean;
  activityId?: string;
  activityType?: ActivityType;
  activityNote?: string | null;
  dueAt?: Date | string | null;
  completedAt?: Date | string | null;
};

const timeFmt = new Intl.DateTimeFormat("es-MX", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Mexico_City",
});
function fmtTime(raw: Date | string | null): string {
  if (!raw) return "";
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? "" : timeFmt.format(d);
}

const META: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  created: { icon: Plus, color: "#047857", bg: "#ecfdf5" },
  edit: { icon: Pencil, color: "#08152b", bg: "#eef3fd" },
  status: { icon: Flag, color: "#b45309", bg: "#fff7ed" },
  assign: { icon: UserCheck, color: "#6d28d9", bg: "#f5f3ff" },
  note: { icon: MessageSquare, color: "#0b1d3a", bg: "#eef3fd" },
  file: { icon: Paperclip, color: "#0e7490", bg: "#ecfeff" },
  activity: { icon: CalendarClock, color: "#0369a1", bg: "#eff6ff" },
};

const ACTIVITY_META: Record<ActivityType, { icon: LucideIcon; color: string; bg: string }> = {
  llamada: { icon: Phone, color: "#0e7490", bg: "#ecfeff" },
  correo_enviado: { icon: Mail, color: "#2456e6", bg: "#eef3fd" },
  cotizacion_enviada: { icon: FileText, color: "#6d28d9", bg: "#f5f3ff" },
  seguimiento: { icon: RefreshCw, color: "#b45309", bg: "#fff7ed" },
  reunion_agendada: { icon: Users, color: "#047857", bg: "#ecfdf5" },
  visita_programada: { icon: MapPin, color: "#be123c", bg: "#fff1f2" },
  tarea_pendiente: { icon: ListChecks, color: "#0b1d3a", bg: "#eef3fd" },
};

// "Hoy" y "Ayer" según el calendario de Guadalajara, no el del navegador.
function dayLabel(raw: Date | string | null): string {
  if (!raw) return "Sin fecha";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  const key = mxDayKey(d);
  if (key === mxDayKey(new Date())) return "Hoy";
  if (key === mxDayKey(new Date(Date.now() - 86_400_000))) return "Ayer";
  return fmtDate(d);
}

function SendButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} /> : <Send className="size-3.5" strokeWidth={2} />}
      {label}
    </button>
  );
}

const DUE_META: Record<DueState, { label: string; color: string; bg: string; border: string }> = {
  vencida: { label: "Vencida", color: "#be123c", bg: "#fff1f2", border: "#fecdd3" },
  hoy: { label: "Hoy", color: "#b45309", bg: "#fff7ed", border: "#fed7aa" },
  proxima: { label: "Próxima", color: "#0369a1", bg: "#eff6ff", border: "#bfdbfe" },
};

// Atajos: sin esto nadie programa nada, abrir el selector de fecha es fricción.
const QUICK_DATES: { label: string; days: number }[] = [
  { label: "Hoy", days: 0 },
  { label: "Mañana", days: 1 },
  { label: "En 3 días", days: 3 },
  { label: "Próxima semana", days: 7 },
];

/** Reloj de Guadalajara como referencia al programar. Se refresca cada minuto. */
function MxClock() {
  // Reloj como store externo: se suscribe a un intervalo de 1 min, nulo en SSR.
  const now = useSyncExternalStore(
    (cb) => {
      const id = setInterval(cb, 60_000);
      return () => clearInterval(id);
    },
    mxClock,
    () => null
  );
  if (!now) return null;
  return (
    <span className="text-[12px] text-ink">
      Guadalajara: <span className="tabular-nums font-medium text-navy">{now}</span>
    </span>
  );
}

function CompleteButton({
  activityId,
  completeActivity,
}: {
  activityId: string;
  completeActivity: (activityId: string) => Promise<void>;
}) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await completeActivity(activityId);
          router.refresh();
        })
      }
      className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-navy transition-colors hover:border-brand hover:text-brand disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-3 animate-spin" strokeWidth={2} /> : <Check className="size-3" strokeWidth={2} />}
      Completar
    </button>
  );
}

const NOTE_VALUE = "nota_libre" as const;
type FormType = ActivityType | typeof NOTE_VALUE;

/**
 * Bitácora viva del lead: combina eventos del sistema, notas libres y actividades
 * programadas (llamada, correo, reunión, tarea...) en una sola línea de tiempo,
 * con el formulario de captura arriba cuando se puede editar.
 */
export function Activity({
  events,
  comments,
  activities,
  editable,
  addComment,
  addActivity,
  completeActivity,
}: {
  events: Event[];
  comments: Comment[];
  activities: ActivityRow[];
  editable: boolean;
  addComment: (formData: FormData) => Promise<void>;
  addActivity: (formData: FormData) => Promise<void>;
  completeActivity: (activityId: string) => Promise<void>;
}) {
  const reduce = useReducedMotion();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const dueRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"programar" | "registrar">("programar");
  // Arranca en "llamada", no en nota libre: el select de este modo no tiene esa
  // opción y quedaba vacío, guardando todo como nota y perdiendo tipo y fecha.
  const [type, setType] = useState<FormType>("llamada");
  const [formError, setFormError] = useState<string | null>(null);

  function setQuickDate(days: number) {
    if (dueRef.current) dueRef.current.value = mxInputValue(days);
  }

  // Lo que falta hacer va arriba y aparte: mezclado en la cronología se pierde.
  const pending = activities
    .filter((a) => a.dueAt && !a.completedAt)
    .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime());

  const historyActivities = activities.filter((a) => !a.dueAt || a.completedAt);

  const items: Item[] = [
    ...events.map((e) => ({ ...e, isNote: false, isActivity: false })),
    ...comments.map((c) => ({
      id: c.id,
      kind: "note",
      detail: c.body,
      createdAt: c.createdAt,
      authorName: c.authorName,
      isNote: true,
      isActivity: false,
    })),
    ...historyActivities.map((a) => ({
      id: `activity-${a.id}`,
      kind: a.type,
      detail: a.completedAt ? ACTIVITY_TYPE_DONE_LABELS[a.type] : ACTIVITY_TYPE_LABELS[a.type],
      createdAt: a.createdAt,
      authorName: a.authorName,
      isNote: false,
      isActivity: true,
      activityId: a.id,
      activityType: a.type,
      activityNote: a.note,
      dueAt: a.dueAt,
      completedAt: a.completedAt,
    })),
  ].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });


  return (
    <div>
      {editable && (
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-end">
            <MxClock />
          </div>
          <div className="mb-3 flex gap-1 rounded-lg border border-line bg-surface p-1">
            {(["programar", "registrar"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setType(m === "programar" ? "llamada" : NOTE_VALUE);
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-[13px] font-semibold transition-colors ${
                  mode === m ? "bg-white text-navy shadow-sm" : "text-ink hover:text-navy"
                }`}
              >
                {m === "programar" ? "Programar acción" : "Registrar o anotar"}
              </button>
            ))}
          </div>

          <form
            ref={formRef}
            action={async (fd) => {
              setFormError(null);
              try {
                if (type === NOTE_VALUE) await addComment(fd);
                else await addActivity(fd);
              } catch {
                setFormError("No se pudo guardar. Revisa los campos e intenta de nuevo.");
                return;
              }
              formRef.current?.reset();
              setType(mode === "programar" ? "llamada" : NOTE_VALUE);
              // La lista viene del servidor: sin esto no aparece hasta recargar.
              router.refresh();
            }}
            className="space-y-2.5"
          >
            {mode === "programar" ? (
              <>
                <div className="flex flex-wrap items-end gap-2.5">
                  <div className="min-w-[180px]">
                    <label htmlFor="activity-type" className="mb-1 block text-[12.5px] font-medium text-ink">
                      Qué hay que hacer
                    </label>
                    <select
                      id="activity-type"
                      name="type"
                      value={type}
                      onChange={(e) => setType(e.target.value as FormType)}
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] text-navy outline-none transition-colors focus:border-brand"
                    >
                      {ACTIVITY_TYPE_ORDER.map((t) => (
                        <option key={t} value={t}>
                          {ACTIVITY_TYPE_LABELS[t]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="min-w-[210px]">
                    <label htmlFor="activity-due" className="mb-1 block text-[12.5px] font-medium text-ink">
                      Cuándo
                    </label>
                    <input
                      ref={dueRef}
                      id="activity-due"
                      type="datetime-local"
                      name="dueAt"
                      required
                      className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] text-navy outline-none transition-colors focus:border-brand"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_DATES.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setQuickDate(q.days)}
                      className="rounded-full border border-line bg-white px-2.5 py-1 text-[12px] font-medium text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="min-w-[200px]">
                <label htmlFor="activity-type" className="mb-1 block text-[12.5px] font-medium text-ink">
                  Tipo
                </label>
                <select
                  id="activity-type"
                  name="type"
                  value={type}
                  onChange={(e) => setType(e.target.value as FormType)}
                  className="w-full max-w-[280px] rounded-lg border border-line bg-white px-3 py-2 text-[13.5px] text-navy outline-none transition-colors focus:border-brand"
                >
                  <option value={NOTE_VALUE}>Nota libre</option>
                  {ACTIVITY_TYPE_ORDER.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_DONE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor="activity-body" className="mb-1 block text-[12.5px] font-medium text-ink">
                  {type === NOTE_VALUE ? "Nueva nota" : "Nota (opcional)"}
                </label>
                <textarea
                  key={`${mode}-${type}`}
                  id="activity-body"
                  name={type === NOTE_VALUE ? "body" : "note"}
                  rows={2}
                  required={type === NOTE_VALUE}
                  placeholder={
                    mode === "programar"
                      ? "Con qué propósito, qué acordaron, qué preparar."
                      : "Deja constancia de lo que ya pasó."
                  }
                  className="w-full resize-y rounded-lg border border-line bg-white px-3 py-2 text-[14px] leading-relaxed text-navy outline-none transition-colors focus:border-brand"
                />
              </div>
              <SendButton label={mode === "programar" ? "Programar" : "Agregar"} />
            </div>
            {formError && (
              <p className="text-[12.5px] text-[#be123c]">{formError}</p>
            )}
          </form>
        </div>
      )}

      {pending.length > 0 ? (
        <div className="mb-6">
          <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
            Pendientes ({pending.length})
          </h3>
          <ul className="space-y-2">
            {pending.map((a) => {
              const state = dueState(a.dueAt!);
              const dm = DUE_META[state];
              const Icon = ACTIVITY_META[a.type].icon;
              return (
                <li
                  key={a.id}
                  style={{ background: dm.bg, borderColor: dm.border }}
                  className="flex items-start gap-3 rounded-lg border px-3.5 py-2.5"
                >
                  <span
                    style={{ color: dm.color }}
                    className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-white"
                  >
                    <Icon className="size-3" strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[13.5px] font-semibold text-navy">
                        {ACTIVITY_TYPE_LABELS[a.type]}
                      </span>
                      <span
                        style={{ color: dm.color }}
                        className="rounded-full bg-white px-1.5 py-px text-[11px] font-semibold"
                      >
                        {dm.label}
                      </span>
                      <span className="text-[12px] tabular-nums text-ink">{fmtDateTime(a.dueAt!)}</span>
                    </div>
                    {a.note && (
                      <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-relaxed text-navy">{a.note}</p>
                    )}
                    {editable && (
                      <CompleteButton activityId={a.id} completeActivity={completeActivity} />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        editable && (
          <p className="mb-6 rounded-lg border border-dashed border-line px-3.5 py-3 text-[13px] text-ink">
            Sin acciones pendientes. Programa la siguiente para no perder el seguimiento.
          </p>
        )
      )}

      {(pending.length > 0 || items.length > 0) && (
        <h3 className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">Historial</h3>
      )}

      {items.length === 0 ? (
        <p className="text-[13.5px] text-ink">Aún no hay actividad.</p>
      ) : (
        <ul className="relative">
          <span className="absolute bottom-3 left-[11px] top-3 w-px bg-line" aria-hidden />
          {items.map((e, i) => {
            const m = e.isActivity
              ? ACTIVITY_META[e.activityType!]
              : (META[e.kind] ?? { icon: Circle, color: "#5b6678", bg: "#f6f8fb" });
            const Icon = m.icon;
            const label = dayLabel(e.createdAt);
            const showDay = i === 0 || label !== dayLabel(items[i - 1].createdAt);
            return (
              <motion.li
                key={e.id}
                initial={reduce ? false : { opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: Math.min(i * 0.035, 0.3), ease: "easeOut" }}
                className="relative flex gap-3 pb-4 last:pb-0"
              >
                <span
                  style={{ color: m.color, background: m.bg }}
                  className="relative z-10 mt-px inline-flex size-6 shrink-0 items-center justify-center rounded-full ring-4 ring-white"
                >
                  <Icon className="size-3" strokeWidth={2} />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  {showDay && (
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                      {label}
                    </p>
                  )}
                  {e.isNote ? (
                    <div className="rounded-lg border border-line bg-surface px-3.5 py-2.5">
                      <div className="mb-1 flex items-center gap-1.5">
                        <span className="grid size-5 place-items-center rounded-full bg-navy text-[9px] font-semibold text-white">
                          {initials(e.authorName)}
                        </span>
                        <span className="text-[12.5px] font-medium text-navy">
                          {e.authorName ?? "Sistema"}
                        </span>
                        <span className="text-ink/40">·</span>
                        <span className="text-[12px] tabular-nums text-ink">{fmtTime(e.createdAt)}</span>
                      </div>
                      <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-navy">{e.detail}</p>
                    </div>
                  ) : e.isActivity ? (
                    <div className="rounded-lg border border-line bg-surface px-3.5 py-2.5">
                      <div className="mb-1 flex flex-wrap items-center gap-1.5">
                        <span className="grid size-5 place-items-center rounded-full bg-navy text-[9px] font-semibold text-white">
                          {initials(e.authorName)}
                        </span>
                        <span className="text-[12.5px] font-medium text-navy">{e.detail}</span>
                        <span className="text-ink/40">·</span>
                        <span className="text-[12px] tabular-nums text-ink">{fmtTime(e.createdAt)}</span>
                        {e.completedAt && (
                          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#047857]">
                            <CheckCircle2 className="size-3" strokeWidth={2} />
                            Completada
                          </span>
                        )}
                      </div>
                      {e.activityNote && (
                        <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-navy">{e.activityNote}</p>
                      )}
                      {e.dueAt && (
                        <p className="mt-1 text-[12px] text-ink">
                          Programada para <span className="tabular-nums">{fmtDateTime(e.dueAt)}</span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <p className="text-[13.5px] leading-snug text-navy">{e.detail}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink">
                        <span className="font-medium text-navy">{e.authorName ?? "Sistema"}</span>
                        <span className="text-ink/40">·</span>
                        <span className="tabular-nums">{fmtTime(e.createdAt)}</span>
                      </p>
                    </>
                  )}
                </div>
              </motion.li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
