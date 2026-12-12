"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

type Variant = "up" | "left" | "right" | "scale" | "blur";

const initialFor: Record<Variant, Record<string, number | string>> = {
  up: { opacity: 0, y: 18 },
  left: { opacity: 0, x: -24 },
  right: { opacity: 0, x: 24 },
  scale: { opacity: 0, scale: 0.96 },
  blur: { opacity: 0, y: 14, filter: "blur(8px)" },
};

const animateFor: Record<Variant, Record<string, number | string>> = {
  up: { opacity: 1, y: 0 },
  left: { opacity: 1, x: 0 },
  right: { opacity: 1, x: 0 },
  scale: { opacity: 1, scale: 1 },
  blur: { opacity: 1, y: 0, filter: "blur(0px)" },
};

export default function Reveal({
  children,
  delay = 0,
  className,
  immediate = false,
  variant = "up",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  immediate?: boolean;
  variant?: Variant;
}) {
  const transition = { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const };
  const initial = initialFor[variant];
  const animate = animateFor[variant];

  // immediate: anima al montar (para contenido above-the-fold, nunca queda invisible).
  if (immediate) {
    return (
      <motion.div
        className={className}
        initial={initial}
        animate={animate}
        transition={transition}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={animate}
      viewport={{ once: true, amount: 0.15 }}
      transition={transition}
    >
      {children}
    </motion.div>
  );
}
