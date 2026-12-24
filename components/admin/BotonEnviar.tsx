"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

/** Botón de formulario que se bloquea y avisa mientras se procesa. */
export default function BotonEnviar({
  children,
  ocupado,
  disabled,
  className = "",
}: {
  children: string;
  ocupado: string;
  disabled?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      className={`btn-primary h-11 w-full disabled:cursor-not-allowed ${pending ? "opacity-80" : "disabled:opacity-50"} ${className}`}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {pending ? ocupado : children}
    </button>
  );
}
