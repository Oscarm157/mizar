// Verificación de Cloudflare Turnstile. Es una capa OPCIONAL sobre honeypot +
// rate-limit: si no hay secret o el formulario no envía token (solo /contacto monta
// el widget hoy), se omite para no romper los demás formularios. Cuando llega un
// token, se valida estrictamente. Así activar la llave no tumba la captación.
export async function verifyTurnstile(token: unknown, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return true;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5_000),
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
