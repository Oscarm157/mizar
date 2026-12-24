"use client";

import { useState } from "react";
import { Check, Circle } from "lucide-react";
import BotonEnviar from "./BotonEnviar";
import { inputClass, labelClass } from "./fieldStyles";

export default function PasswordRequirements({
  submitLabel,
  temporal = true,
  email,
}: {
  submitLabel: string;
  /** Si la persona viene de una contraseña temporal, se le pide que sea distinta. */
  temporal?: boolean;
  /** Cuenta a la que pertenece, para que el llavero del teléfono la guarde completa. */
  email?: string;
}) {
  const [value, setValue] = useState("");
  const [visible, setVisible] = useState(false);
  const rules = [
    { label: "Al menos 8 caracteres", met: value.length >= 8 },
    ...(temporal ? [{ label: "Distinta a la temporal", met: value.length > 0 }] : []),
  ];

  return (
    <>
      {email && <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />}
      <label htmlFor="password" className={labelClass}>
        Nueva contraseña
      </label>
      <div className="relative">
        <input
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          required
          minLength={8}
          autoFocus
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby="requisitos"
          className={`${inputClass} pr-24`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute bottom-0 right-0 h-11 cursor-pointer px-3.5 text-[0.88rem] font-semibold text-navy hover:text-brand"
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>

      <ul id="requisitos" className="mt-3 space-y-1.5">
        {rules.map((r) => (
          <li key={r.label} className="flex items-center gap-2 text-[0.88rem] text-ink">
            {r.met ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-700" strokeWidth={2.5} />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-ink/60" strokeWidth={1.8} />
            )}
            {r.label}
          </li>
        ))}
      </ul>

      <BotonEnviar ocupado="Guardando…" disabled={!rules.every((r) => r.met)} className="mt-5">
        {submitLabel}
      </BotonEnviar>
    </>
  );
}
