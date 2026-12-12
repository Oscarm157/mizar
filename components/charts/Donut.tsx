"use client";

import { motion } from "motion/react";

export default function Donut() {
  const r = 18;
  const c = 2 * Math.PI * r;
  const pct = 0.68;

  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
      <circle cx="24" cy="24" r={r} fill="none" stroke="#e3eafc" strokeWidth="6" />
      <motion.circle
        cx="24"
        cy="24"
        r={r}
        fill="none"
        stroke="#0b1d3a"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`}
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: pct }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: "easeInOut", delay: 0.3 }}
      />
    </svg>
  );
}
