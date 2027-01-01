"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { readAttribution } from "@/lib/attribution";
import { trackEvent } from "@/lib/analytics";
import { isGraphicId, type GraphicId } from "./ChatGraphic";

// Asistente conversacional de Mizar (portado del de BG Consulting): responde como
// un ChatGPT de la empresa y, mientras platica, va calificando al visitante y
// pidiendo sus datos. Al tener nombre + un contacto, guarda el lead en el CRM.

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** El asistente no respondió: la burbuja ofrece WhatsApp y el formulario. */
  fallback?: boolean;
  /** Gráfico explicativo que acompaña la respuesta (ver ChatGraphic). */
  graphic?: GraphicId;
  /** Fichas resumidas que acompañan la respuesta, en carrusel. */
  properties?: ChatCard[];
};
export type ChatCard = { slug: string; title: string; place: string; price: string; tag: string; off: number | null; image: string };
export type LeadInfo = { name?: string; email?: string; phone?: string };
export type Qualification = {
  perfil?: string;
  interes?: string;
  ubicacion?: string;
  presupuesto?: string;
  formaPago?: string;
  urgencia?: string;
};

export const QUAL_KEYS: (keyof Qualification)[] = [
  "perfil",
  "interes",
  "ubicacion",
  "presupuesto",
  "formaPago",
  "urgencia",
];

const MAX_NUDGES = 1;

type ChatState = {
  isOpen: boolean;
  messages: Message[];
  isStreaming: boolean;
  isTyping: boolean;
  leadInfo: LeadInfo;
  leadSaved: boolean;
  qualification: Qualification;
  suggestedReplies: string[];
  nudgeCount: number;
  /** Identifica la conversación en el CRM; se crea con el primer mensaje. */
  sessionId?: string;
  context?: string;
  openChat: (prompt?: string) => void;
  closeChat: () => void;
  setContext: (c?: string) => void;
  sendMessage: (text: string) => Promise<void>;
  sendNudge: () => Promise<void>;
  reset: () => void;
};

const uid = () => crypto.randomUUID();

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => {
      const saveLead = (lead: LeadInfo, transcript: { role: string; content: string }[]) => {
        const attr = readAttribution();
        fetch("/api/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: lead.name,
            email: lead.email,
            phone: lead.phone,
            source: "chat",
            sourceUrl: window.location.pathname,
            qualification: { ...get().qualification, propiedad: get().context },
            transcript: transcript.slice(-24),
            sessionId: get().sessionId,
            utmSource: attr?.utmSource,
            utmMedium: attr?.utmMedium,
            utmCampaign: attr?.utmCampaign,
          }),
        })
          .then((r) => {
            if (r.ok) trackEvent("generate_lead", { origen: "chat", interes: get().qualification.interes ?? "" });
          })
          .catch(console.error);
      };

      const streamTurn = async (apiMessages: { role: string; content: string }[], nudge = false) => {
        const assistantId = uid();
        let leadJustCompleted = false;

        const run = async (): Promise<string> => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 25000);
          let res: Response;
          try {
            res = await fetch("/api/chat", {
              method: "POST",
              signal: controller.signal,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                messages: apiMessages,
                currentLead: get().leadInfo,
                qualification: get().qualification,
                context: get().context,
                nudge,
                sessionId: get().sessionId,
                sourceUrl: window.location.pathname,
              }),
            });
          } finally {
            clearTimeout(timeout);
          }
          if (!res.ok || !res.body) throw new Error(`chat ${res.status}`);

          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let acc = "";
          let buf = "";
          let rendered = 0;
          const setContent = (text: string) =>
            set((s) => ({ messages: s.messages.map((m) => (m.id === assistantId ? { ...m, content: text } : m)) }));
          // Efecto máquina de escribir: el texto llega a borbotones y se drena parejo.
          const timer = setInterval(() => {
            if (rendered >= acc.length) return;
            rendered = Math.min(acc.length, rendered + Math.max(2, Math.ceil((acc.length - rendered) * 0.14)));
            setContent(acc.slice(0, rendered));
          }, 30);

          const handle = (line: string): boolean => {
            if (!line.startsWith("data: ")) return false;
            const raw = line.slice(6).trim();
            if (raw === "[DONE]") return true;
            try {
              const evt = JSON.parse(raw);
              if (evt.type === "text") acc += evt.text;
              if (evt.type === "error") acc += evt.message;
              if (evt.type === "properties" && Array.isArray(evt.items)) {
                const properties = (evt.items as ChatCard[]).slice(0, 6);
                set((s) => ({ messages: s.messages.map((m) => (m.id === assistantId ? { ...m, properties } : m)) }));
              }
              if (evt.type === "tool_call" && evt.tool === "suggest_replies") {
                set({ suggestedReplies: (evt.input?.options ?? []).slice(0, 4) });
              }
              if (evt.type === "tool_call" && evt.tool === "show_graphic" && isGraphicId(evt.input?.id)) {
                const graphic = evt.input.id as GraphicId;
                const shown = get().messages.some((m) => m.graphic === graphic);
                if (!shown) set((s) => ({ messages: s.messages.map((m) => (m.id === assistantId ? { ...m, graphic } : m)) }));
              }
              if (evt.type === "tool_call" && evt.tool === "update_qualification") {
                const next = { ...get().qualification };
                for (const k of QUAL_KEYS) if (evt.input?.[k]) next[k] = String(evt.input[k]).slice(0, 200);
                set({ qualification: next });
              }
              if (evt.type === "tool_call" && evt.tool === "update_lead_info") {
                const lead = { ...get().leadInfo };
                for (const k of ["name", "email", "phone"] as const) {
                  if (evt.input?.[k]) lead[k] = String(evt.input[k]).slice(0, 200);
                }
                set({ leadInfo: lead });
                if (!get().leadSaved && lead.name && (lead.email || lead.phone)) {
                  set({ leadSaved: true });
                  leadJustCompleted = true;
                  saveLead(lead, apiMessages);
                }
              }
            } catch {
              /* línea malformada */
            }
            return false;
          };

          try {
            let done = false;
            while (!done) {
              const { done: end, value } = await reader.read();
              if (end) break;
              buf += decoder.decode(value, { stream: true });
              const lines = buf.split("\n");
              buf = lines.pop() ?? "";
              for (const l of lines) if (handle(l)) { reader.cancel(); done = true; break; }
            }
            if (!done && buf.trim()) handle(buf);
            if (leadJustCompleted && !/asesor/i.test(acc)) {
              acc += `${acc.trim() ? "\n\n" : ""}Gracias, tus datos quedaron registrados. Un asesor de Mizar te contactará en horario hábil, normalmente el mismo día.`;
            }
          } finally {
            clearInterval(timer);
            setContent(acc);
          }
          return acc;
        };

        set((s) => ({
          isTyping: false,
          isStreaming: true,
          suggestedReplies: [],
          messages: [...s.messages, { id: assistantId, role: "assistant", content: "" }],
        }));
        try {
          let out = "";
          try {
            out = await run();
          } catch {
            out = await run();
          }
          set((s) => ({
            isStreaming: false,
            messages: out ? s.messages : s.messages.filter((m) => m.id !== assistantId),
          }));
        } catch {
          set((s) => ({
            isStreaming: false,
            isTyping: false,
            messages: [
              ...s.messages.filter((m) => m.id !== assistantId),
              ...(nudge
                ? []
                : [
                    {
                      id: uid(),
                      role: "assistant" as const,
                      content: "En este momento el chat no está disponible. Escríbenos por WhatsApp o déjanos tus datos y un asesor te contactará hoy mismo.",
                      fallback: true,
                    },
                  ]),
            ],
          }));
        }
      };

      return {
        isOpen: false,
        messages: [],
        isStreaming: false,
        isTyping: false,
        leadInfo: {},
        leadSaved: false,
        qualification: {},
        suggestedReplies: [],
        nudgeCount: 0,
        context: undefined,
        openChat: (prompt) => {
          set({ isOpen: true });
          trackEvent("chat_abierto", {});
          if (prompt && !get().isStreaming) void get().sendMessage(prompt);
        },
        closeChat: () => set({ isOpen: false }),
        setContext: (c) => set({ context: c }),
        sendMessage: async (text) => {
          if (!get().sessionId) set({ sessionId: uid() });
          set((s) => ({
            messages: [...s.messages, { id: uid(), role: "user", content: text }],
            isTyping: true,
            suggestedReplies: [],
          }));
          const api = get().messages.map((m) => ({ role: m.role, content: m.content }));
          await streamTurn(api);
        },
        sendNudge: async () => {
          const { messages, isStreaming, isTyping, leadSaved, nudgeCount } = get();
          if (isStreaming || isTyping || leadSaved || nudgeCount >= MAX_NUDGES) return;
          const last = messages[messages.length - 1];
          if (!last || last.role !== "assistant") return;
          set({ nudgeCount: nudgeCount + 1, isTyping: true });
          await streamTurn(messages.map((m) => ({ role: m.role, content: m.content })), true);
        },
        reset: () =>
          set({ messages: [], leadInfo: {}, leadSaved: false, qualification: {}, suggestedReplies: [], nudgeCount: 0, sessionId: undefined }),
      };
    },
    {
      name: "mizar_chat",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({
        messages: s.messages,
        leadInfo: s.leadInfo,
        leadSaved: s.leadSaved,
        qualification: s.qualification,
        nudgeCount: s.nudgeCount,
        sessionId: s.sessionId,
      }),
    }
  )
);
