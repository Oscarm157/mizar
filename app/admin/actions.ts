"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/schema";
import {
  CRM_COOKIE,
  hashPassword,
  verifyPassword,
  signSession,
} from "@/lib/crm-auth";
import { requireUser, requireAdmin } from "@/lib/crm-session";
import { hashInviteToken } from "@/lib/crm-invite";
import { findReset, resetToken, RESET_MINUTES } from "@/lib/crm-reset";
import { sendEmail, escHtml } from "@/lib/email";
import { SITE } from "@/lib/site";

const SECURE_COOKIE = process.env.PREVIEW_INSECURE_COOKIE !== "1";

// Marca legible por JS de que hay un admin en este navegador: enciende el botón
// flotante "Editar" en el sitio. No concede permisos (las actions validan sesión).
const ADMIN_FLAG = "vt_admin";
// Activa el modo edición al abrir el sitio desde el panel.
const EDIT_FLAG = "vt_edit";

// Rate-limit de login por IP (en memoria, best-effort): frena fuerza bruta.
const LOGIN_WINDOW_MS = 5 * 60_000;
const LOGIN_MAX = 8;
const loginHits = new Map<string, number[]>();
function loginRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (loginHits.get(ip) ?? []).filter((t) => now - t < LOGIN_WINDOW_MS);
  recent.push(now);
  loginHits.set(ip, recent);
  return recent.length > LOGIN_MAX;
}

// Admin de arranque desde el entorno. Lo crea si ese correo no existe y, mientras
// no haya completado su primer acceso (mustChangePassword), su contraseña sigue a
// la del entorno. Nunca toca a un usuario que ya definió su propia contraseña.
async function seedAdminIfNeeded() {
  const email = process.env.CRM_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.CRM_ADMIN_PASSWORD;
  if (!email || !password) return;
  const rows = await db.select().from(users).where(eq(users.email, email));
  const u = rows[0];
  if (!u) {
    await db.insert(users).values({
      email,
      name: "Admin",
      passwordHash: await hashPassword(password),
      role: "admin",
      mustChangePassword: true,
    });
    return;
  }
  if (u.mustChangePassword && !(await verifyPassword(password, u.passwordHash))) {
    await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, u.id));
  }
}

export async function login(formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (loginRateLimited(ip)) redirect("/admin/login?error=1");
  await seedAdminIfNeeded();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const rows = await db.select().from(users).where(eq(users.email, email));
  const u = rows[0];
  if (!u || !u.active || !(await verifyPassword(password, u.passwordHash))) {
    redirect("/admin/login?error=1");
  }

  const jar = await cookies();
  jar.set(CRM_COOKIE, await signSession(u.id, Math.floor(Date.now() / 1000)), {
    httpOnly: true,
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  if (u.role === "admin") {
    jar.set(ADMIN_FLAG, "1", {
      secure: SECURE_COOKIE,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  redirect(u.mustChangePassword ? "/admin/cambiar-password" : "/admin");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(CRM_COOKIE);
  jar.delete(ADMIN_FLAG);
  jar.delete(EDIT_FLAG);
  redirect("/admin/login");
}

// Abre el sitio en modo edición desde el panel (botón "Editar sitio").
export async function enterEditMode() {
  await requireAdmin();
  const jar = await cookies();
  jar.set(EDIT_FLAG, "1", {
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/");
}

export async function changePassword(formData: FormData) {
  const me = await requireUser();
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) redirect("/admin/cambiar-password?error=1");
  const [current] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, me.id));
  if (current && (await verifyPassword(password, current.passwordHash))) {
    redirect("/admin/cambiar-password?error=same");
  }
  const now = Date.now();
  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(password),
      mustChangePassword: false,
      // Invalida las demás sesiones; la cookie actual se re-emite abajo.
      passwordChangedAt: new Date(now - 2000),
    })
    .where(eq(users.id, me.id));
  const jar = await cookies();
  jar.set(CRM_COOKIE, await signSession(me.id, Math.floor(now / 1000)), {
    httpOnly: true,
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

/** Busca al invitado por su enlace; null si no existe, ya se usó o venció. */
export async function findInvite(token: string) {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const [u] = await db.select().from(users).where(eq(users.inviteTokenHash, hashInviteToken(token)));
  if (!u || !u.active || !u.inviteExpiresAt || u.inviteExpiresAt.getTime() < Date.now()) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

export async function acceptInvite(token: string, formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (loginRateLimited(ip)) redirect(`/admin/login/invitacion/${token}?error=1`);
  const inv = await findInvite(token);
  if (!inv) redirect("/admin/login?error=1");
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) redirect(`/admin/login/invitacion/${token}?error=1`);
  const now = Date.now();
  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(password),
      mustChangePassword: false,
      inviteTokenHash: null,
      inviteExpiresAt: null,
      passwordChangedAt: new Date(now - 2000),
    })
    .where(eq(users.id, inv.id));
  const jar = await cookies();
  jar.set(CRM_COOKIE, await signSession(inv.id, Math.floor(now / 1000)), {
    httpOnly: true,
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  if (inv.role === "admin") {
    jar.set(ADMIN_FLAG, "1", { secure: SECURE_COOKIE, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  }
  redirect("/admin");
}

// Solicitudes de recuperación por correo (en memoria, best-effort): evita llenar un buzón.
const RESET_WINDOW_MS = 15 * 60_000;
const RESET_MAX = 3;
const resetHits = new Map<string, number[]>();
function resetRateLimited(email: string): boolean {
  const now = Date.now();
  const recent = (resetHits.get(email) ?? []).filter((t) => now - t < RESET_WINDOW_MS);
  recent.push(now);
  resetHits.set(email, recent);
  return recent.length > RESET_MAX;
}

/**
 * Envía el enlace para crear una contraseña nueva. La respuesta es siempre la misma,
 * y el trabajo ocurre después de responder, para no revelar qué correos tienen cuenta.
 */
export async function requestPasswordReset(formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/admin/login/recuperar?error=1");
  const limitado = loginRateLimited(`reset:${ip}`) || resetRateLimited(email);

  if (!limitado) {
    after(async () => {
      const [u] = await db.select().from(users).where(eq(users.email, email));
      if (!u || !u.active) return;
      // La dirección sale de la configuración, no de la petición: así nadie puede
      // provocar un correo con un enlace hacia otro sitio.
      const link = `${SITE.url}/admin/login/restablecer/${resetToken(u)}`;
      const res = await sendEmail({
        to: u.email,
        subject: "Crea una contraseña nueva para el panel de Mizar Credit",
        html: `
          <div style="font-family:sans-serif;font-size:15px;color:#011f5b;line-height:1.5">
            <p>Hola ${escHtml(u.name)}:</p>
            <p>Recibimos una solicitud para cambiar la contraseña de tu cuenta en el panel de Mizar Credit. Abre este enlace para crear una nueva:</p>
            <p><a href="${link}" style="display:inline-block;background:#011f5b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Crear contraseña nueva</a></p>
            <p style="font-size:13px;color:#5b6678">El enlace vence en ${RESET_MINUTES} minutos y se usa una sola vez. Si no lo solicitaste, ignora este correo: tu contraseña sigue igual.</p>
          </div>`.trim(),
      });
      if (!res.ok) console.error("reset: email not sent", res.error);
    });
  }
  redirect("/admin/login/recuperar?enviado=1");
}

/** Guarda la contraseña nueva, cierra las demás sesiones e inicia la actual. */
export async function resetPassword(token: string, formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const volver = `/admin/login/restablecer/${encodeURIComponent(token)}`;
  if (loginRateLimited(ip)) redirect(`${volver}?error=1`);
  const u = await findReset(token);
  if (!u) redirect(volver);
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) redirect(`${volver}?error=1`);
  const now = Date.now();
  const hecho = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(password),
      mustChangePassword: false,
      inviteTokenHash: null,
      inviteExpiresAt: null,
      passwordChangedAt: new Date(now - 2000),
    })
    // Si el enlace se usó dos veces a la vez, solo vale la primera.
    .where(and(eq(users.id, u.id), eq(users.passwordHash, u.passwordHash)))
    .returning({ id: users.id });
  if (hecho.length === 0) redirect(volver);
  const jar = await cookies();
  jar.set(CRM_COOKIE, await signSession(u.id, Math.floor(now / 1000)), {
    httpOnly: true,
    secure: SECURE_COOKIE,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  if (u.role === "admin") {
    jar.set(ADMIN_FLAG, "1", { secure: SECURE_COOKIE, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  } else {
    jar.delete(ADMIN_FLAG);
  }
  redirect("/admin");
}
