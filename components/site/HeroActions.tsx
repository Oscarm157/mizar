"use client";

import { MessageCircle } from "lucide-react";
import { openChat, openLead, type LeadContext } from "@/lib/ui-events";

// Botones cliente reutilizables dentro de páginas server.
export function ChatButton({
  children,
  prompt,
  className = "btn-accent",
}: {
  children: React.ReactNode;
  prompt?: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={() => openChat(prompt)} className={className}>
      {children}
    </button>
  );
}

export function LeadButton({
  children,
  ctx,
  className = "btn-accent",
}: {
  children: React.ReactNode;
  ctx?: LeadContext;
  className?: string;
}) {
  return (
    <button type="button" onClick={() => openLead(ctx)} className={className}>
      {children}
    </button>
  );
}

export function AskBubble({ text }: { text: string }) {
  return (
    <button
      type="button"
      onClick={() => openChat(text)}
      className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-4 py-2.5 text-left text-[0.85rem] font-medium text-white ring-1 ring-white/20 transition-colors hover:bg-white/20"
    >
      <MessageCircle className="h-4 w-4 shrink-0 text-accent" />
      {text}
    </button>
  );
}
