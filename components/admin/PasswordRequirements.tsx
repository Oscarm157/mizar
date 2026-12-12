"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { inputClass, labelClass } from "./fieldStyles";

export default function PasswordRequirements({
  submitLabel,
}: {
  submitLabel: string;
}) {
  const [value, setValue] = useState("");
  const rules = [
    { label: "Al menos 8 caracteres", met: value.length >= 8 },
    { label: "Distinta a la temporal", met: value.length > 0 },
  ];
  const canSubmit = rules.every((r) => r.met);

  return (
    <>
      <label htmlFor="password" className={labelClass}>
        Nueva contraseña
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minLength={8}
        autoFocus
        autoComplete="new-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={inputClass}
        placeholder="Al menos 8 caracteres"
      />

      <ul className="mt-3.5 space-y-1.5">
        {rules.map((r) => (
          <li
            key={r.label}
            className={`flex items-center gap-1.5 text-[0.8rem] transition-colors ${
              r.met ? "text-ink" : "text-ink/45"
            }`}
          >
            <Check
              className={`h-3.5 w-3.5 ${r.met ? "text-brand" : "text-ink/30"}`}
              strokeWidth={2}
            />
            {r.label}
          </li>
        ))}
      </ul>

      <button
        type="submit"
        disabled={!canSubmit}
        className="btn-primary mt-5 h-11 w-full disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitLabel}
      </button>
    </>
  );
}
