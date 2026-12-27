"use client";

import { useState } from "react";

/** Campo numérico que se puede vaciar mientras se escribe: el cálculo conserva el último valor válido. */
export function CampoNumero({ value, onChange, min, max, step, className }: { value: number; onChange: (n: number) => void; min: number; max?: number; step?: number; className: string }) {
  const [borrador, setBorrador] = useState<string | null>(null);
  return (
    <input
      className={className}
      type="number"
      inputMode="decimal"
      min={min}
      max={max}
      step={step}
      value={borrador ?? value}
      onChange={(e) => {
        setBorrador(e.target.value);
        const n = Number(e.target.value);
        if (e.target.value !== "" && Number.isFinite(n)) onChange(Math.min(max ?? Infinity, Math.max(min, n)));
      }}
      onBlur={() => setBorrador(null)}
    />
  );
}
