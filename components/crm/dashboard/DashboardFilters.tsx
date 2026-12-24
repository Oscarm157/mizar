"use client";

import { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { ChevronDown } from "lucide-react";

type Agent = { id: string; name: string };

const RANGES = [
  { value: "month", label: "Este mes" },
  { value: "30d", label: "30 días" },
  { value: "90d", label: "90 días" },
  { value: "year", label: "Año" },
  { value: "all", label: "Todo" },
] as const;

const SOURCES = [
  { value: "all", label: "Todas las fuentes" },
  { value: "form", label: "Formulario" },
  { value: "chat", label: "Asesor IA" },
  { value: "manual", label: "Manual" },
  { value: "canal:TikTok", label: "TikTok" },
  { value: "canal:Meta", label: "Meta" },
  { value: "canal:Google Ads", label: "Google Ads" },
];

function NativeSelect({
  ariaLabel,
  value,
  onChange,
  options,
}: {
  ariaLabel: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none sm:h-10 rounded-lg border-2 border-line bg-white pl-3 pr-8 text-[14px] font-medium text-navy transition-colors hover:border-brand/40"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink" />
    </div>
  );
}

export function DashboardFilters({
  agents,
  showAgent,
}: {
  agents: Agent[];
  showAgent: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  const range = params.get("range") ?? "30d";
  const owner = params.get("owner") ?? "";
  const source = params.get("source") ?? "";

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    startTransition(() => {
      const qs = next.toString();
      router.replace(qs ? `/admin?${qs}` : "/admin", { scroll: false });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2" data-pending={pending ? "" : undefined}>
      {/* control segmentado de rango */}
      <div className="inline-flex rounded-lg border-2 border-line bg-surface p-0.5">
        {RANGES.map((r) => {
          const on = r.value === range;
          return (
            <button
              key={r.value}
              type="button"
              onClick={() => setParam("range", r.value === "30d" ? "" : r.value)}
              className={`relative h-10 rounded-md sm:h-9 px-3 text-[14px] font-medium transition-colors ${
                on ? "text-white" : "text-navy/70 hover:text-navy"
              }`}
            >
              {on && (
                <motion.span
                  layoutId="v-range-pill"
                  className="absolute inset-0 rounded-md bg-brand"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative z-10">{r.label}</span>
            </button>
          );
        })}
      </div>

      {showAgent && (
        <div className="w-full sm:w-[185px]">
          <NativeSelect
            ariaLabel="Agente"
            value={owner || "all"}
            onChange={(v) => setParam("owner", v === "all" ? "" : v)}
            options={[
              { value: "all", label: "Todos los agentes" },
              ...agents.map((a) => ({ value: a.id, label: a.name })),
            ]}
          />
        </div>
      )}

      <div className="w-full sm:w-[180px]">
        <NativeSelect
          ariaLabel="Origen"
          value={source || "all"}
          onChange={(v) => setParam("source", v === "all" ? "" : v)}
          options={SOURCES}
        />
      </div>
    </div>
  );
}
