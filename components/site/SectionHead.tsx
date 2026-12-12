import type { ReactNode } from "react";

export default function SectionHead({
  title,
  sub,
  action,
  dark = false,
  center = false,
}: {
  /** Ya no se pinta (era ruido visual); se acepta por compatibilidad. */
  eyebrow?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  action?: ReactNode;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <div
      className={`mb-8 flex flex-col gap-4 sm:mb-10 ${
        center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"
      }`}
    >
      <div className="max-w-2xl">
        <h2
          className={`text-[1.75rem] font-bold leading-[1.15] tracking-tight sm:text-[2.25rem] ${
            dark ? "text-white" : "text-navy"
          }`}
        >
          {title}
        </h2>
        {sub && (
          <p className={`mt-3 text-[0.98rem] leading-relaxed ${dark ? "text-white/70" : "text-ink"}`}>{sub}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
