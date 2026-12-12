import { NextRequest, NextResponse } from "next/server";
import { lookup } from "node:dns/promises";
import { requireUser } from "@/lib/crm-session";
import { canManageBlog } from "@/lib/crm-permissions";

export const runtime = "nodejs";
// Hay portales lentos: sin margen la ruta se corta antes que el propio fetch.
export const maxDuration = 60;

// Un portal lento tarda más de 10 s en el primer byte. El presupuesto es total
// (no por salto) para que una cadena de redirecciones no lo multiplique.
const TOTAL_BUDGET_MS = 30_000;

// Varios medios responden 403 o cuelgan la conexión ante un User-Agent de bot.
const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "es-MX,es;q=0.9,en;q=0.8",
} as const;

// Rangos privados/locales aplicados a la IP REAL resuelta (anti-SSRF por DNS).
function isPrivateIp(ip: string): boolean {
  const h = ip.toLowerCase();
  return (
    h === "0.0.0.0" ||
    h === "::1" ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h.startsWith("fc") ||
    h.startsWith("fd") ||
    h.startsWith("fe80")
  );
}

// Valida protocolo, host y la IP real resuelta. Se aplica a la URL original y a
// CADA salto de redirección: seguirlas a ciegas reabriría el SSRF que esto cierra.
async function assertPublicUrl(raw: string): Promise<URL | null> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase();
  const isPrivate =
    host === "localhost" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    host === "[::1]" ||
    host.startsWith("[fc") ||
    host.startsWith("[fd") ||
    host.startsWith("[fe80");
  if (isPrivate) return null;

  try {
    const { address } = await lookup(host.replace(/^\[|\]$/g, ""));
    if (isPrivateIp(address)) return null;
  } catch {
    return null;
  }
  return url;
}

// Sigue redirecciones a mano (http→https, barra final, CDN: la mayoría de los
// portales redirigen) revalidando el destino en cada salto.
async function fetchFollowingRedirects(start: URL, maxHops = 4): Promise<Response> {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let current = start;
  for (let hop = 0; hop <= maxHops; hop++) {
    const left = deadline - Date.now();
    if (left <= 0) throw new Error("timeout");
    const res = await fetch(current, {
      headers: BROWSER_HEADERS,
      redirect: "manual",
      signal: AbortSignal.timeout(left),
    });
    if (res.status < 300 || res.status > 399) return res;

    const location = res.headers.get("location");
    if (!location) return res;
    const next = await assertPublicUrl(new URL(location, current).toString());
    if (!next) throw new Error("redirect_blocked");
    current = next;
  }
  throw new Error("too_many_redirects");
}

export async function POST(req: NextRequest) {
  try {
    const me = await requireUser();
    if (!canManageBlog(me.role)) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const rawUrl: string = body.url ?? "";

  const url = await assertPublicUrl(rawUrl);
  if (!url) {
    return NextResponse.json({ error: "URL no permitida" }, { status: 400 });
  }

  try {
    const res = await fetchFollowingRedirects(url);
    if (!res.ok) {
      return NextResponse.json({ error: `La URL devolvió ${res.status}` }, { status: 422 });
    }
    const html = await res.text();
    // Extracción simple: quitar tags HTML y limpiar espacios.
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/\s{3,}/g, "\n\n")
      .trim()
      .slice(0, 20_000);

    if (!text) {
      return NextResponse.json({ error: "No se pudo extraer texto legible." }, { status: 422 });
    }
    return NextResponse.json({ text });
  } catch (e: unknown) {
    // Sin exponer detalle interno (DNS, hostnames), pero diciendo qué falló:
    // "no se pudo procesar" a secas deja al usuario sin saber qué intentar.
    console.error("blog/extract:", { url: url.hostname, error: e });
    const name = e instanceof Error ? e.name : "";
    const msg = e instanceof Error ? e.message : "";
    if (name === "TimeoutError" || msg === "timeout") {
      return NextResponse.json(
        {
          error:
            "La página tardó demasiado en responder. Copia el texto y pégalo en la pestaña Texto.",
        },
        { status: 504 }
      );
    }
    if (msg === "redirect_blocked" || msg === "too_many_redirects") {
      return NextResponse.json(
        { error: "La URL redirige a un destino no permitido." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "No se pudo leer la página. Copia el texto y pégalo en la pestaña Texto." },
      { status: 502 }
    );
  }
}
