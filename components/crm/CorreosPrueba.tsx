"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { enviarPrueba, guardarAviso } from "@/app/admin/(panel)/configuracion/correos/actions";
import { Interruptor } from "@/components/crm/Interruptor";
import type { ReglaCorreo } from "@/lib/emails-muestra";

type Muestra = { id: string; nombre: string; cuando: string; aQuien: string; regla?: ReglaCorreo; nota: string; notaApagado?: string; subject: string; html: string };

export function CorreosPrueba({ correos, inicial, destino, reglas }: { correos: Muestra[]; inicial?: string; destino: string; reglas: Record<ReglaCorreo, boolean> }) {
  const [id, setId] = useState(correos.find((x) => x.id === inicial)?.id ?? correos[0].id);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [para, setPara] = useState(destino);
  const [activos, setActivos] = useState(reglas);
  const [aviso, setAviso] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [alto, setAlto] = useState(720);
  const [guardando, setGuardando] = useState(false);
  const c = correos.find((x) => x.id === id) ?? correos[0];

  // La vista ocupa el alto exacto de cada correo. Se mide al cargar, y también al
  // abrir la pantalla o girar el teléfono, porque el primero carga antes que React.
  const vista = useRef<HTMLIFrameElement>(null);
  const medir = () => {
    const h = vista.current?.contentDocument?.body?.scrollHeight;
    if (h) setAlto(h);
  };
  useEffect(() => {
    const id = requestAnimationFrame(medir);
    window.addEventListener("resize", medir);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", medir);
    };
  }, []);

  const enviar = async () => {
    setPending(true);
    setMsg(await enviarPrueba(c.id, para).catch(() => ({ ok: false, text: "No se pudo enviar. Intenta de nuevo." })));
    setPending(false);
  };

  const cambiar = async (regla: ReglaCorreo, v: boolean) => {
    if (regla === "avisoLead" && !v && !window.confirm("Ninguna persona recibirá un correo al registrarse un lead nuevo. ¿Deseas desactivar este aviso?")) return;
    setActivos((a) => ({ ...a, [regla]: v }));
    setAviso(null);
    setGuardando(true);
    try {
      await guardarAviso(regla, v);
      setAviso({ ok: true, text: "Cambio guardado." });
    } catch {
      setActivos((a) => ({ ...a, [regla]: !v }));
      setAviso({ ok: false, text: "No se guardó el cambio. Intenta de nuevo." });
    }
    setGuardando(false);
  };

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-line bg-white">
      <div className="grid grid-cols-2 gap-2 border-b-2 border-line p-3 sm:flex sm:flex-wrap">
        {correos.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === c.id}
            disabled={pending || guardando}
            onClick={() => {
              setId(x.id);
              setMsg(null);
              setAviso(null);
            }}
            className={`cursor-pointer rounded-lg border-2 px-3.5 py-2 text-left text-[14px] font-semibold leading-tight transition-colors ${
              x.id === c.id ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy/50"
            }`}
          >
            {x.nombre}
            <span className={`mt-0.5 block text-[13px] font-medium ${x.id === c.id ? "text-white/85" : "text-ink"}`}>{!x.regla ? "Siempre activo" : activos[x.regla] ? "Activo" : "Inactivo"}</span>
          </button>
        ))}
      </div>
      <div className="grid bg-[#eceff7] lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="border-b-2 border-line bg-white p-5 lg:border-b-0 lg:border-r-2">
          <div className="mb-5 border-b-2 border-line pb-4">
            {c.regla ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-[15px] font-semibold text-navy">Enviar este correo</p>
                <Interruptor on={activos[c.regla]} onChange={(v) => cambiar(c.regla!, v)} label={`Enviar el correo ${c.nombre}`} textos={["Activo", "Inactivo"]} textoAntes disabled={guardando} />
              </div>
            ) : null}
            <p className="text-[14px] leading-snug text-ink">{(c.regla && !activos[c.regla] && c.notaApagado) || c.nota}</p>
            <p role="status" className={`text-[14px] font-semibold ${aviso ? "mt-1.5" : ""} ${aviso?.ok ? "text-[#15803d]" : "text-[#be123c]"}`}>
              {aviso?.text}
            </p>
          </div>
          <dl className="space-y-3 text-[14.5px] leading-snug text-navy">
            {[
              ["Asunto", c.subject],
              ["Momento de envío", c.cuando],
              ["Destinatario", c.aQuien],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] font-medium text-ink">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <form
            noValidate
            className="mt-5 border-t-2 border-line pt-4"
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
          >
            <label htmlFor="correo-prueba" className="text-[14px] font-semibold text-navy">
              Enviar una prueba a
            </label>
            <input
              id="correo-prueba"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              value={para}
              onChange={(e) => {
                setPara(e.target.value);
                setMsg(null);
              }}
              placeholder="Ej.: nombre@gmail.com"
              className="mt-1.5 h-11 w-full rounded-lg border-2 border-line bg-white px-3 text-[16px] text-navy outline-none focus:border-navy"
            />
            <button type="submit" disabled={pending || !para.trim()} className="btn-primary mt-3 w-full whitespace-nowrap px-3 disabled:opacity-60">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              {pending ? "Enviando" : "Enviar prueba"}
            </button>
          </form>
          <p role="status" className={`mt-2 break-words text-[14px] font-semibold ${msg?.ok ? "text-[#15803d]" : "text-[#be123c]"}`}>
            {msg?.text}
          </p>
        </div>
        <iframe
          key={c.id} title={`Vista del correo: ${c.nombre}`} srcDoc={c.html} sandbox="allow-same-origin"
          tabIndex={-1}
          ref={vista}
          onLoad={medir}
          style={{ height: alto }}
          className="pointer-events-none w-full"
        />
      </div>
    </div>
  );
}
