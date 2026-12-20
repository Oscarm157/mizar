"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { X, ArrowUp, RotateCcw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import ChatGraphic from "./ChatGraphic";
import { waLink } from "@/lib/contact";
import { openLead } from "@/lib/ui-events";
import { useChatStore, type Qualification } from "./useChatStore";

const STEPS: { key: keyof Qualification; label: string }[] = [
  { key: "perfil", label: "Perfil" },
  { key: "interes", label: "Busca" },
  { key: "ubicacion", label: "Dónde" },
  { key: "presupuesto", label: "Presupuesto" },
  { key: "formaPago", label: "Pago" },
];

const SUGERENCIAS = [
  "¿Cómo funcionan los lotes a 10 años?",
  "Busco casa con entrega inmediata",
  "¿Qué es una cesión de derechos?",
  "Soy broker, ¿cómo trabajamos?",
];

function Typing() {
  return (
    <div className="flex items-center gap-1.5 py-1" aria-label="Escribiendo">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-2 w-2 rounded-full bg-violet/60"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ repeat: Infinity, duration: 1, delay: i * 0.18 }}
        />
      ))}
    </div>
  );
}

export default function ChatWidget() {
  const s = useChatStore();
  const pathname = usePathname() ?? "";
  const [input, setInput] = useState("");
  const [panelStyle, setPanelStyle] = useState<React.CSSProperties>({});
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Abrir desde cualquier botón del sitio (openChat() de lib/ui-events).
  useEffect(() => {
    const on = (e: Event) => {
      window.__mizarChatPending = undefined;
      s.openChat((e as CustomEvent<{ prompt?: string }>).detail?.prompt);
    };
    window.addEventListener("mizar:chat", on);
    if (window.__mizarChatPending) {
      const p = window.__mizarChatPending.prompt;
      window.__mizarChatPending = undefined;
      s.openChat(p);
    }
    return () => window.removeEventListener("mizar:chat", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Contexto: si el visitante está en una ficha, el bot sabe de qué propiedad habla.
  useEffect(() => {
    const t = document.querySelector<HTMLElement>("[data-chat-context]")?.dataset.chatContext;
    s.setContext(t || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Teclado en celular: el panel sube con el viewport visible.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      if (window.innerWidth >= 768) return;
      const kb = window.innerHeight - vv.height - vv.offsetTop;
      setPanelStyle(kb > 50 ? { bottom: `${kb}px`, top: "auto", height: `${vv.height}px` } : {});
    };
    vv.addEventListener("resize", update);
    return () => vv.removeEventListener("resize", update);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [s.messages, s.isTyping]);

  useEffect(() => {
    if (!s.isOpen) return;
    const t = setTimeout(() => inputRef.current?.focus(), 300);
    return () => clearTimeout(t);
  }, [s.isOpen]);

  // Un solo recordatorio amable por conversación, al minuto de silencio.
  useEffect(() => {
    if (!s.isOpen || s.isStreaming || s.isTyping || s.leadSaved) return;
    const t = setTimeout(() => s.sendNudge(), 60000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.messages, s.isOpen, s.isStreaming, s.isTyping, s.leadSaved]);

  useEffect(() => {
    if (window.innerWidth < 768) document.body.style.overflow = s.isOpen ? "hidden" : "";
  }, [s.isOpen]);

  if (pathname.startsWith("/admin")) return null;

  const send = (text?: string) => {
    const c = (text ?? input).trim();
    if (!c || s.isStreaming) return;
    setInput("");
    void s.sendMessage(c);
  };
  const captured = STEPS.filter((st) => s.qualification[st.key]);

  return (
    <>
      <AnimatePresence>
        {s.isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.28 }}
            style={panelStyle}
            className="fixed inset-0 z-[130] flex flex-col overflow-hidden bg-white md:inset-auto md:bottom-6 md:right-6 md:h-[min(640px,calc(100dvh-48px))] md:w-[400px] md:rounded-[1.5rem] md:border md:border-line md:shadow-card-float"
            role="dialog"
            aria-label="Asistente de Mizar"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 bg-mizar-gradient px-4 py-3.5 text-white">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/img/marca/mariana.webp" alt="" width={44} height={44} className="h-11 w-11 rounded-full border-2 border-white/60 object-cover" />
                <div className="leading-tight">
                  <p className="text-[0.95rem] font-semibold">Mariana de Mizar</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[0.75rem] text-white/75">
                    <span className="h-2 w-2 rounded-full bg-[#4ade80]" /> En línea, responde al momento
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {s.messages.length > 0 && (
                  <button type="button" onClick={s.reset} aria-label="Nueva conversación" className="rounded-full p-2 text-white/80 hover:bg-white/10">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button type="button" onClick={s.closeChat} aria-label="Cerrar chat" className="rounded-full p-2 hover:bg-white/10">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {captured.length > 0 && (
              <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-surface px-4 py-2.5">
                <span className="shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-ink/70">Tu búsqueda</span>
                {captured.map((st) => (
                  <span key={st.key} className="shrink-0 whitespace-nowrap rounded-full bg-white px-2.5 py-1 text-[0.75rem] font-medium text-navy ring-1 ring-line">
                    {s.qualification[st.key]}
                  </span>
                ))}
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5">
              {s.messages.length === 0 && (
                <div>
                  <p className="text-[1.05rem] font-semibold text-navy">Hola, soy Mariana de Mizar, tu asistente virtual.</p>
                  <p className="mt-1.5 text-[0.92rem] leading-relaxed text-ink">
                    Te ayudo a encontrar lote, terreno o casa, a calcular tu enganche y a resolver dudas. Pregúntame lo que quieras.
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    {SUGERENCIAS.map((q) => (
                      <button key={q} type="button" onClick={() => send(q)} className="rounded-2xl border border-line px-4 py-3 text-left text-[0.88rem] font-medium text-navy transition-colors hover:border-violet hover:bg-brand-light">
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {s.messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={m.id} className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-tr-md bg-navy px-3.5 py-2.5 text-[0.9rem] leading-relaxed text-white">{m.content}</div>
                  </div>
                ) : (
                  <div key={m.id} className="max-w-[90%] rounded-2xl rounded-tl-md bg-surface px-3.5 py-2.5 text-[0.9rem] leading-relaxed text-navy">
                    {m.graphic && m.content && <ChatGraphic id={m.graphic} />}
                    {m.content ? (
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                          strong: ({ children }) => <strong className="font-bold">{children}</strong>,
                          // Las listas son el "desglose": cada renglón separado por una línea, como un recibo.
                          ul: ({ children }) => (
                            <ul className="mb-2 divide-y divide-line rounded-xl border-2 border-line bg-white px-3 last:mb-0">{children}</ul>
                          ),
                          ol: ({ children }) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>,
                          li: ({ children }) => <li className="py-1.5 tabular-nums">{children}</li>,
                          hr: () => <hr className="my-2 border-line" />,
                          a: ({ children, href }) => (
                            <a href={href} className="font-semibold text-accent-dark underline underline-offset-2">
                              {children}
                            </a>
                          ),
                        }}
                      >
                        {m.content}
                      </ReactMarkdown>
                    ) : (
                      i === s.messages.length - 1 && <Typing />
                    )}
                    {m.fallback && (
                      <div className="mt-3 grid gap-2">
                        <a
                          href={waLink()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-xl bg-[#25D366] px-4 py-2.5 text-center text-[0.88rem] font-semibold text-white"
                        >
                          Escribir por WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            s.closeChat();
                            openLead({ title: "Te contactamos hoy mismo" });
                          }}
                          className="rounded-xl border border-navy/20 bg-white px-4 py-2.5 text-[0.88rem] font-semibold text-navy"
                        >
                          Dejar mis datos
                        </button>
                      </div>
                    )}
                  </div>
                )
              )}
              {s.isTyping && (
                <div className="w-fit rounded-2xl bg-surface px-3.5 py-2.5"><Typing /></div>
              )}
              {s.suggestedReplies.length > 0 && !s.isStreaming && (
                <div className="flex flex-wrap gap-2">
                  {s.suggestedReplies.map((r) => (
                    <button key={r} type="button" onClick={() => send(r)} className="rounded-full border border-violet/40 bg-white px-3.5 py-2 text-[0.84rem] font-medium text-violet hover:bg-brand-light">
                      {r}
                    </button>
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex shrink-0 items-center gap-2 border-t border-line bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                placeholder="Escribe tu pregunta..."
                className="min-w-0 flex-1 rounded-full border border-line bg-surface px-4 py-3 text-[16px] text-navy outline-none focus:border-violet focus:bg-white md:text-[0.92rem]"
              />
              <button type="submit" disabled={!input.trim() || s.isStreaming} aria-label="Enviar" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white disabled:opacity-40">
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {!s.isOpen && (
        <button
          type="button"
          onClick={() => s.openChat()}
          aria-label="Chatea con la asesora Mariana, atención inmediata"
          className="fixed bottom-6 right-6 z-[85] hidden cursor-pointer items-center gap-3 rounded-full border-2 border-navy bg-white p-1.5 text-left 2xl:py-2 2xl:pl-2 2xl:pr-5 text-navy shadow-card-float transition-colors hover:bg-brand-light md:flex"
        >
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/marca/mariana.webp" alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#22c55e] opacity-60 motion-safe:animate-[ping_2.4s_cubic-bezier(0,0,0.2,1)_infinite]" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22c55e]" />
            </span>
          </span>
          <span className="hidden leading-tight 2xl:block">
            <span className="block text-[0.92rem] font-bold">Asesora Mariana</span>
            <span className="block text-[0.78rem] font-medium text-[#15803d]">Disponible · Atención inmediata</span>
          </span>
        </button>
      )}
    </>
  );
}
