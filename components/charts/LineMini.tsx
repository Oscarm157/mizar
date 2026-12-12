"use client";

import { motion } from "motion/react";

export default function LineMini() {
  const points = [
    [0, 30],
    [20, 24],
    [40, 27],
    [60, 16],
    [80, 19],
    [100, 8],
    [120, 4],
  ];
  const path = "M " + points.map((p) => `${p[0]},${p[1]}`).join(" L ");
  const area = `M 0,40 L ${points.map((p) => `${p[0]},${p[1]}`).join(" L ")} L 120,40 Z`;

  return (
    <svg viewBox="0 0 120 40" className="h-10 w-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b1d3a" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0b1d3a" stopOpacity="0" />
        </linearGradient>
      </defs>
      <motion.path
        d={area}
        fill="url(#lineFill)"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.5 }}
      />
      <motion.path
        d={path}
        fill="none"
        stroke="#0b1d3a"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1, ease: "easeInOut", delay: 0.2 }}
      />
    </svg>
  );
}
