import { marked } from "marked";

// Render seguro de Markdown. Descarta HTML crudo embebido (anti-XSS almacenado:
// <script>, <img onerror>, etc.) y neutraliza enlaces javascript:. El markdown
// legítimo (encabezados, listas, énfasis, enlaces http, imágenes) sigue intacto.
marked.setOptions({ breaks: true, gfm: true });
marked.use({
  renderer: { html: () => "" },
  walkTokens: (token) => {
    if (token.type === "link") {
      const t = token as { href?: string };
      if (t.href && /^\s*javascript:/i.test(t.href)) t.href = "#";
    }
  },
});

export function renderMarkdown(md: string): string {
  return marked.parse(md) as string;
}
