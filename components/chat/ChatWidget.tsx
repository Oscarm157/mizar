"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Phone, Minus, ArrowUp, ArrowRight, RotateCcw, Maximize2, Minimize2 } from "lucide-react";
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import ChatGraphic from "./ChatGraphic";
import { waLink, telHref } from "@/lib/contact";
import { SALUDO } from "@/lib/chat/saludo";
import { openLead } from "@/lib/ui-events";
import { useChatStore, type ChatCard, type Qualification } from "./useChatStore";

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

// Estilos del Markdown del chat. Las listas son el "desglose": cada renglón separado por una línea, como un recibo.
const MD: Components = {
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
                        };

/** Separa la pregunta final del mensaje para resaltarla: el visitante no debe pasarla de largo. */
function splitQuestion(content: string, streaming: boolean): { body: string; question: string } {
  if (streaming) return { body: content, question: "" };
  const m = content.trimEnd().match(/^([\s\S]*?)(¿[^¿?\n]{3,200}\?)$/);
  if (!m) return { body: content, question: "" };
  return { body: m[1].trimEnd(), question: m[2] };
}

/** Fichas mega resumidas, deslizables: foto, precio y botón para abrir la propiedad. */
function ChatCarousel({ items, onGo }: { items: ChatCard[]; onGo: () => void }) {
  return (
    <div className="no-scrollbar -mx-3.5 mt-2 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3.5 pb-1">
      {items.map((c) => (
        <Link
          key={c.slug}
          href={`/propiedades/${c.slug}`}
          onClick={() => {
            if (window.innerWidth < 768) onGo();
          }}
          className="flex w-[68%] max-w-[230px] shrink-0 snap-start flex-col md:w-[210px] overflow-hidden rounded-xl border-2 border-line bg-white"
        >
          <span className="relative block h-[104px] w-full bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute left-2 top-2 max-w-[62%] truncate rounded-md bg-navy/90 px-1.5 py-0.5 text-[0.66rem] font-semibold text-white">{c.tag}</span>
            {c.off ? (
              <span className="absolute right-2 top-2 rounded-md bg-accent px-1.5 py-0.5 text-[0.7rem] font-bold text-white">-{c.off}%</span>
            ) : null}
          </span>
          <span className="flex flex-1 flex-col px-2.5 py-2">
            <span className="truncate text-[0.88rem] font-bold leading-tight text-navy">{c.title}</span>
            <span className="truncate text-[0.76rem] text-ink">{c.place}</span>
            <span className="mt-1 text-[0.92rem] font-bold tabular-nums text-navy">{c.price}</span>
            <span className="mt-2 inline-flex items-center justify-center gap-1 rounded-lg bg-navy px-2 py-1.5 text-[0.8rem] font-semibold text-white">
              Ver propiedad <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}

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
  const [big, setBig] = useState(false);
  // Al bajar, la pastilla se reduce a la foto para no tapar formularios ni botones.
  const [mini, setMini] = useState(false);
  useEffect(() => {
    const on = () => setMini(window.scrollY > 240);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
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

  // Teclado en celular (iOS desplaza la página al abrirlo): el panel se ancla al área
  // realmente visible, tanto al cambiar de tamaño como al desplazarse el viewport.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !s.isOpen) return;
    let lastH = vv.height;
    const update = () => {
      if (window.innerWidth >= 768) return setPanelStyle({});
      setPanelStyle({ top: `${vv.offsetTop}px`, bottom: "auto", height: `${vv.height}px` });
      // Al abrirse el teclado el área se encoge: se baja a lo más reciente (la pregunta de Mariana).
      if (vv.height < lastH - 80) requestAnimationFrame(() => endRef.current?.scrollIntoView({ block: "end" }));
      lastH = vv.height;
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [s.isOpen]);

  // Al llegar una respuesta, la vista queda al inicio de esa respuesta (no al final):
  // el visitante lee desde arriba y baja a su ritmo. Solo se mueve cuando entra un
  // mensaje nuevo, no mientras el texto se va escribiendo.
  const lastId = s.messages[s.messages.length - 1]?.id;
  const lastRole = s.messages[s.messages.length - 1]?.role;
  useEffect(() => {
    if (lastRole === "assistant" && lastId) {
      // Si justo antes está la pregunta del visitante, se deja a la vista como contexto.
      const prev = s.messages[s.messages.length - 2];
      const anchor = prev?.role === "user" ? prev.id : lastId;
      document.getElementById(`chat-msg-${anchor}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastId, lastRole, s.isTyping]);

  // Al abrir el chat (o reabrirlo) se muestra lo más reciente, no la mitad de la conversación.
  useEffect(() => {
    if (!s.isOpen) return;
    const t = setTimeout(() => endRef.current?.scrollIntoView({ block: "end" }), 320);
    return () => clearTimeout(t);
  }, [s.isOpen]);

  useEffect(() => {
    // En celular no se enfoca solo: abriría el teclado y taparía la conversación.
    if (!s.isOpen || window.innerWidth < 768) return;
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

  // Con el chat abierto en celular la página de atrás queda fija (en iOS no basta overflow:hidden).
  useEffect(() => {
    if (!s.isOpen || window.innerWidth >= 768) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, width: b.width, overflow: b.overflow };
    b.position = "fixed";
    b.top = `-${y}px`;
    b.width = "100%";
    b.overflow = "hidden";
    return () => {
      b.position = prev.position;
      b.top = prev.top;
      b.width = prev.width;
      b.overflow = prev.overflow;
      window.scrollTo({ top: y, behavior: "instant" });
    };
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
            className={`fixed inset-0 z-[130] flex flex-col overflow-hidden bg-white md:inset-auto md:bottom-6 md:right-6 md:rounded-[1.5rem] md:border-2 md:border-line md:shadow-card-float md:transition-[width,height] md:duration-200 ${big ? "md:h-[calc(100dvh-48px)] md:w-[min(760px,calc(100vw-48px))]" : "md:h-[min(720px,calc(100dvh-48px))] md:w-[400px]"}`}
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
                    <span className="h-2 w-2 rounded-full bg-[#4ade80]" /> <span className="whitespace-nowrap">En línea · responde al momento</span>
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {s.messages.length > 0 && (
                  <button type="button" onClick={s.reset} aria-label="Nueva conversación" className="rounded-full p-2 text-white/80 hover:bg-white/10">
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setBig((v) => !v)}
                  aria-label={big ? "Reducir chat" : "Ampliar chat"}
                  title={big ? "Reducir" : "Ampliar"}
                  className="hidden rounded-full p-2 text-white/80 hover:bg-white/10 md:inline-flex"
                >
                  {big ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button type="button" onClick={s.closeChat} aria-label="Minimizar chat" title="Minimizar" className="rounded-full p-2 hover:bg-white/10">
                  <Minus className="h-5 w-5" strokeWidth={2.6} />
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

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-5">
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
                  <div key={m.id} id={`chat-msg-${m.id}`} className="flex scroll-mt-3 justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-tr-md bg-navy px-3.5 py-2.5 text-[0.9rem] leading-relaxed text-white">{m.content}</div>
                  </div>
                ) : (
                  <div key={m.id} id={`chat-msg-${m.id}`} className="max-w-[90%] scroll-mt-3 rounded-2xl rounded-tl-md bg-surface px-3.5 py-2.5 text-[0.9rem] leading-relaxed text-navy">
                    {/* El saludo va antes del gráfico; la respuesta, después. */}
                    {m.content.startsWith(SALUDO) && <p className="mb-2">{SALUDO}</p>}
                    {m.graphic && m.content && <ChatGraphic id={m.graphic} />}
                    {m.content && m.content.trim() !== SALUDO ? (
                      (() => {
                        const { body, question } = splitQuestion(m.content.startsWith(SALUDO) ? m.content.slice(SALUDO.length).trimStart() : m.content, i === s.messages.length - 1 && s.isStreaming);
                        return (
                          <>
                            {body && <ReactMarkdown components={MD}>{body}</ReactMarkdown>}
                            {m.properties && m.properties.length > 0 && <ChatCarousel items={m.properties} onGo={s.closeChat} />}
                            {question && (
                              <p className="mt-2.5 rounded-xl border-l-4 border-accent bg-white px-3 py-2.5 text-[0.95rem] font-semibold leading-snug text-navy shadow-card-sm">
                                {question}
                              </p>
                            )}
                          </>
                        );
                      })()
                    ) : (
                      i === s.messages.length - 1 && s.isStreaming && <Typing />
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
              {/* Cierre: ya dejó sus datos. Se le ofrece contactar de inmediato si no quiere esperar. */}
              {s.leadSaved && !s.isStreaming && !s.isTyping && (
                <div className="rounded-2xl border-2 border-navy/20 bg-surface p-3.5">
                  <p className="text-[0.88rem] leading-relaxed text-navy">
                    <strong className="font-semibold">Recibimos tus datos.</strong> Nuestro equipo te contactará a la
                    brevedad. Si prefieres contactarnos en este momento:
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a href={telHref()} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-navy text-[0.88rem] font-semibold text-white">
                      <Phone className="size-4" /> Llamar
                    </a>
                    <a href={waLink()} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center rounded-xl bg-[#128C4B] text-[0.88rem] font-semibold text-white">
                      WhatsApp
                    </a>
                  </div>
                </div>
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
                onFocus={() => setTimeout(() => endRef.current?.scrollIntoView({ block: "end" }), 350)}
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
          className={`group/pill fixed bottom-6 right-6 z-[85] hidden cursor-pointer items-center rounded-full border-2 border-navy bg-white py-2 pl-2 text-left text-navy shadow-card-float transition-all duration-200 hover:bg-brand-light md:flex ${mini ? "pr-2 hover:pr-5" : "pr-5"}`}
        >
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/marca/mariana.webp" alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-[#22c55e] opacity-60 motion-safe:animate-[ping_2.4s_cubic-bezier(0,0,0.2,1)_infinite]" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22c55e]" />
            </span>
          </span>
          <span className={`overflow-hidden whitespace-nowrap leading-tight transition-all duration-200 ${mini ? "max-w-0 opacity-0 group-hover/pill:ml-3 group-hover/pill:max-w-[240px] group-hover/pill:opacity-100" : "ml-3 max-w-[240px]"}`}>
            <span className="block text-[0.92rem] font-bold">Asesora Mariana</span>
            <span className="block text-[0.78rem] font-medium text-[#15803d]">Disponible · Atención inmediata</span>
          </span>
        </button>
      )}
    </>
  );
}
