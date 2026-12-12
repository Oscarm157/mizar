import type { ReactNode } from "react";
import Eyebrow from "./Eyebrow";

export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  dot = false,
  align = "left",
  className = "",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  dot?: boolean;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div
      className={`${align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"} ${className}`}
    >
      {eyebrow && <Eyebrow dot={dot}>{eyebrow}</Eyebrow>}
      <h2 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-navy sm:text-3xl">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-3 text-[1rem] leading-relaxed text-ink">{subtitle}</p>
      )}
    </div>
  );
}
