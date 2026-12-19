"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { FaqGroup } from "@/lib/faq";

export default function Faq({ groups, initial }: { groups: FaqGroup[]; initial?: string }) {
  const [tab, setTab] = useState(initial ?? groups[0]?.key);
  const [open, setOpen] = useState<number | null>(0);
  const group = groups.find((g) => g.key === tab) ?? groups[0];

  return (
    <div className={groups.length > 1 ? "grid gap-6 lg:grid-cols-[260px_1fr] lg:gap-10" : "max-w-3xl"}>
      <div className={`${groups.length > 1 ? "flex" : "hidden"} no-scrollbar -mx-5 gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:px-0`}>
        {groups.map((g) => (
          <button
            key={g.key}
            type="button"
            onClick={() => {
              setTab(g.key);
              setOpen(0);
            }}
            className={`shrink-0 rounded-full px-5 py-3 text-left text-[0.9rem] font-semibold transition-colors lg:rounded-2xl ${
              tab === g.key ? "bg-navy text-white" : "bg-surface text-navy hover:bg-brand-light"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className="divide-y divide-line rounded-3xl border border-line bg-white">
        {group.items.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left sm:px-6"
              >
                <span className="text-[0.98rem] font-semibold text-navy">{item.q}</span>
                <Plus className={`h-5 w-5 shrink-0 text-violet transition-transform ${isOpen ? "rotate-45" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25 }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-5 text-[0.93rem] leading-relaxed text-ink sm:px-6">{item.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}
