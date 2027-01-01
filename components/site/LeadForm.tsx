"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import TurnstileWidget from "@/components/TurnstileWidget";
import { readAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/analytics";

export const PERFILES = ["Inversionista", "Broker", "Comprador para vivir"] as const;
export const INTERESES = [
  "Lote con financiamiento",
  "Casa o departamento con entrega inmediata",
  "Terreno o macrolote",
  "Compra-venta",
  "Cesión de derechos",
  "Vender mi propiedad",
  "Otro",
];

const field =
  "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[0.95rem] text-navy outline-none transition-colors placeholder:text-ink/60 focus:border-navy focus:ring-2 focus:ring-navy/10";

export default function LeadForm({
  interes,
  propiedad,
  propertyId,
  mensaje,
  onDone,
  compact = false,
  redirectOnDone = false,
  perfil: perfilInicial,
  descarga,
}: {
  descarga?: { href: string; label: string };
  /** Si no es uno de PERFILES, se envía tal cual y no se muestra el selector. */
  perfil?: string;
  interes?: string;
  propiedad?: string;
  propertyId?: string;
  mensaje?: string;
  onDone?: () => void;
  compact?: boolean;
  redirectOnDone?: boolean;
}) {
  const router = useRouter();
  const [perfil, setPerfil] = useState<string>(perfilInicial ?? "Inversionista");
  const [state, setState] = useState<"idle" | "sending" | "ok" | "error">("idle");
  const [token, setToken] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending");
    const attr = readAttribution();
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(fd.get("name") ?? ""),
          email: String(fd.get("email") ?? ""),
          phone: String(fd.get("phone") ?? ""),
          source: "form",
          sourceUrl: window.location.pathname,
          propertyId,
          qualification: {
            perfil,
            interes: String(fd.get("interes") ?? interes ?? ""),
            ubicacion: String(fd.get("ciudad") ?? ""),
            propiedad,
            mensaje: String(fd.get("mensaje") ?? ""),
          },
          honeypot: String(fd.get("website") ?? ""),
          turnstileToken: token || undefined,
          utmSource: attr?.utmSource,
          utmMedium: attr?.utmMedium,
          utmCampaign: attr?.utmCampaign,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("ok");
      trackEvent("generate_lead", { perfil, interes: interes ?? "", origen: "formulario" });
      if (redirectOnDone) router.push("/contacto/gracias");
      onDone?.();
    } catch {
      setState("error");
    }
  }

  if (state === "ok" && !redirectOnDone) {
    return (
      <div className="rounded-2xl bg-accent-light p-6 text-center">
        <p className="text-[1.15rem] font-semibold text-navy">Gracias. Recibimos tus datos.</p>
        <p className="mt-1.5 text-[0.92rem] text-ink">Un asesor te contactará en horario hábil, normalmente el mismo día.</p>
        {descarga && (
          <a href={descarga.href} target="_blank" rel="noopener" className="btn-primary mt-5 justify-center">
            {descarga.label}
          </a>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <fieldset hidden={!!perfilInicial && !(PERFILES as readonly string[]).includes(perfilInicial)}>
        <legend className="mb-2 text-[0.92rem] font-semibold text-navy">¿Para qué la buscas?</legend>
        {/* Control segmentado: una sola caja con tres opciones, no tres botones sueltos. */}
        <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-line bg-surface p-1">
          {PERFILES.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPerfil(p)}
              aria-pressed={perfil === p}
              className={`rounded-lg px-1.5 py-2.5 text-[0.82rem] font-semibold leading-tight transition-colors ${
                perfil === p ? "bg-navy text-white shadow-card-sm" : "text-navy hover:bg-white"
              }`}
            >
              {p === "Comprador para vivir" ? "Para vivir" : p === "Inversionista" ? "Para invertir" : "Soy broker"}
            </button>
          ))}
        </div>
      </fieldset>
      <input name="name" required maxLength={200} autoComplete="name" placeholder="Nombre*" className={field} />
      <div className={`grid gap-3.5 ${compact ? "" : "sm:grid-cols-2"}`}>
        <input name="phone" required type="tel" inputMode="tel" maxLength={30} autoComplete="tel" placeholder="WhatsApp*" className={field} />
        <input name="email" type="email" maxLength={200} autoComplete="email" placeholder="Correo (opcional)" className={field} />
      </div>
      {/* Menos campos = más leads desde el celular. El interés solo se pregunta
          en el formulario general; en los demás ya viene del contexto. */}
      {interes ? (
        <input type="hidden" name="interes" value={interes} />
      ) : (
        <select name="interes" defaultValue="" className={field}>
          <option value="">¿Qué te interesa?</option>
          {INTERESES.map((i) => (
            <option key={i} value={i}>{i}</option>
          ))}
        </select>
      )}
      {mensaje ? (
        <>
          <input type="hidden" name="mensaje" value={mensaje} />
          <p className="rounded-xl bg-surface px-4 py-3 text-[0.85rem] leading-relaxed text-navy">{mensaje}</p>
        </>
      ) : !interes && !compact ? (
        <textarea name="mensaje" rows={3} maxLength={2000} placeholder="¿Qué buscas? (opcional)" className={`${field} resize-none`} />
      ) : null}
      {/* Honeypot: invisible para personas */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <TurnstileWidget onToken={setToken} />
      <button type="submit" disabled={state === "sending"} className={`${compact ? "btn-primary" : "btn-accent"} w-full !py-3.5`}>
        {state === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {state === "sending" ? "Enviando..." : "Solicitar información"}
      </button>
      {state === "error" && (
        <p className="text-center text-[0.85rem] text-red-600">No se pudo enviar. Intenta de nuevo o escríbenos por WhatsApp.</p>
      )}
      <p className="text-center text-[0.72rem] leading-snug text-ink/70">
        Sin costo ni compromiso. Al enviar aceptas el{" "}
        <a href="/aviso-de-privacidad" className="underline">aviso de privacidad</a>.
      </p>
    </form>
  );
}
