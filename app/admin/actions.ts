"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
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
