"use client";

import { motion } from "motion/react";

export default function BarMini() {
  const bars = [10, 14, 12, 20, 26, 34];
  const gap = 4;
  const bw = (120 - gap * (bars.length - 1)) / bars.length;

  return (
    <svg viewBox="0 0 120 40" className="h-10 w-full" preserveAspectRatio="none">
      {bars.map((h, i) => (
        <motion.rect
          key={i}
          x={i * (bw + gap)}
          y={40 - h}
          width={bw}
          height={h}
          rx="2"
          fill={i === bars.length - 1 ? "#0b1d3a" : "#bcd0f7"}
          style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
          initial={{ scaleY: 0 }}
          whileInView={{ scaleY: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.25 + i * 0.07, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </svg>
  );
}
