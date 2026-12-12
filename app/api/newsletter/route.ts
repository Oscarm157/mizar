import { z } from "zod";
import { db } from "@/lib/db";
import { subscribers } from "@/lib/schema";
import { verifyTurnstile } from "@/lib/turnstile";

export const runtime = "nodejs";

// Rate limit por IP, best-effort (en memoria, por instancia).
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 10;
const hits = new Map<string, number[]>();
function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  if (recent.length === 0) hits.delete(ip);
  else hits.set(ip, recent);
  return recent.length > RATE_MAX;
}

const Body = z.object({
  email: z.string().trim().email().max(200),
  honeypot: z.string().optional(),
  turnstileToken: z.string().optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  }

  const raw = await req.json().catch(() => null);
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }
  const { email, honeypot } = parsed.data;

  // Honeypot: bot. Se responde ok sin insertar.
  if (honeypot && honeypot.trim()) {
    return Response.json({ ok: true });
  }

  // Turnstile: si está configurado, exige token válido.
  if (!(await verifyTurnstile(parsed.data.turnstileToken, ip))) {
    return Response.json({ ok: false, error: "captcha" }, { status: 403 });
  }

  await db
    .insert(subscribers)
    .values({ email })
    .onConflictDoNothing({ target: subscribers.email });

  return Response.json({ ok: true });
}
