import Anthropic from "@anthropic-ai/sdk";
import type { Tool } from "@anthropic-ai/sdk/resources";
import { BLOG_VOICE } from "./voice";

export type ArticleDraft = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
};

const TOOL: Tool = {
  name: "emit_article",
  description: "Devuelve el artículo de blog redactado a partir de la fuente.",
  input_schema: {
    type: "object" as const,
    properties: {
      slug: { type: "string", description: "kebab-case, corto y descriptivo" },
      title: { type: "string" },
      excerpt: { type: "string", description: "Una oración factual, máximo ~160 caracteres" },
      body: { type: "string", description: "Cuerpo en Markdown, 2 a 4 párrafos" },
    },
    required: ["slug", "title", "excerpt", "body"],
  },
};

const stripDashes = (s: string) => s.replace(/—/g, ", ").replace(/\s*—\s*/g, ", ");

export async function draftFromSource(input: {
  source: string;
  category?: string;
  guidance?: string;
}): Promise<ArticleDraft> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const meta = input.category ? `Categoría: ${input.category}` : "";
  const angle = input.guidance
    ? `Enfoque del editor (síguelo sin inventar datos ni salirte de la fuente): ${input.guidance}\n\n`
    : "";
  const res = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    system: BLOG_VOICE,
    tools: [TOOL],
    tool_choice: { type: "tool", name: "emit_article" },
    messages: [
      {
        role: "user",
        content: `${meta ? meta + "\n\n" : ""}${angle}Texto fuente:\n"""\n${input.source}\n"""\n\nRedacta el artículo siguiendo las reglas de voz. Devuelve la herramienta emit_article.`,
      },
    ],
  });
  const block = res.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") throw new Error("draft_failed");
  const d = block.input as ArticleDraft;
  for (const k of ["title", "excerpt", "body"] as const) {
    if (typeof d[k] === "string") d[k] = stripDashes(d[k]);
  }
  return d;
}
