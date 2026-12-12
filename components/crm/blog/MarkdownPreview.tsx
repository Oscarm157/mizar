"use client";

import { useMemo } from "react";
import { renderMarkdown } from "@/lib/markdown";

export function MarkdownPreview({ children }: { children: string }) {
  const html = useMemo(() => children.trim() ? renderMarkdown(children) : "", [children]);

  if (!html) {
    return <p className="text-[13px] text-ink/40">Nada que previsualizar todavía.</p>;
  }

  return (
    <div
      className="vt-prose"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
