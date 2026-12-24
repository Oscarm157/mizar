"use client";

import type { ReactNode } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ChevronDown, Check } from "lucide-react";

type Props = {
  title: string;
  step: number;
  optional?: boolean;
  complete?: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

export default function AccordionSection({
  title,
  step,
  optional = false,
  complete = false,
  open,
  onToggle,
  children,
}: Props) {
  const reduce = useReducedMotion();

  return (
    <div id={`sec-${step}`} className="scroll-mt-48 overflow-hidden rounded-xl border-2 border-line bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-surface"
      >
        <span
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.78rem] font-bold transition-colors ${
            complete
              ? "bg-brand text-white"
              : open
                ? "bg-brand-light text-brand"
                : "bg-surface text-ink"
          }`}
        >
          {complete ? <Check className="h-4 w-4" /> : step}
        </span>
        <span className="flex-1">
          <span className="text-[0.95rem] font-semibold text-navy">{title}</span>
          {optional && (
            <span className="ml-2 text-[0.74rem] font-medium text-ink/60">Opcional</span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-ink transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-line px-5 py-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
