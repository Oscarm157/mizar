"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { enviarPrueba } from "@/app/admin/(panel)/configuracion/correos/actions";

type Muestra = { id: string; nombre: string; cuando: string; aQuien: string; subject: string; html: string };

export function CorreosPrueba({ correos, destino }: { correos: Muestra[]; destino: string }) {
  const [id, setId] = useState(correos[0].id);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const c = correos.find((x) => x.id === id) ?? correos[0];

  const enviar = () =>
    start(async () => setMsg(await enviarPrueba(c.id).catch(() => ({ ok: false, text: "No se pudo enviar. Intenta de nuevo." }))));

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-line bg-white">
      <div className="grid grid-cols-2 gap-2 border-b-2 border-line p-3 sm:flex sm:flex-wrap">
        {correos.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === c.id}
            onClick={() => {
              setId(x.id);
              setMsg(null);
            }}
            className={`min-h-11 cursor-pointer rounded-lg border-2 px-3.5 text-[14px] font-semibold transition-colors ${
              x.id === c.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"
            }`}
          >
            {x.nombre}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="border-b-2 border-line p-5 lg:border-b-0 lg:border-r-2">
          <dl className="space-y-3 text-[14.5px] leading-snug text-navy">
            {[
              ["Asunto", c.subject],
              ["Cuándo sale", c.cuando],
              ["A quién le llega", c.aQuien],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] font-medium text-ink">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" onClick={enviar} disabled={pending} className="btn-primary mt-5 w-full whitespace-nowrap px-3 disabled:opacity-60">
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
            {pending ? "Enviando" : "Enviarme una prueba"}
          </button>
          <p className="mt-2 break-words text-[13px] text-ink">Solo a {destino}</p>
          <p role="status" className={`mt-2 break-words text-[14px] font-semibold ${msg?.ok ? "text-[#15803d]" : "text-[#be123c]"}`}>
            {msg?.text}
          </p>
        </div>
        <iframe key={c.id} title={`Vista del correo: ${c.nombre}`} srcDoc={c.html} sandbox="" className="h-[62rem] w-full lg:h-[52rem] bg-[#eceff7]" />
      </div>
    </div>
  );
}
