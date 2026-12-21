"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users, leads, type UserRole } from "@/lib/schema";
import { hashPassword } from "@/lib/crm-auth";
import { requireAdmin, type CurrentUser } from "@/lib/crm-session";
import { newInvite, INVITE_DAYS } from "@/lib/crm-invite";
import { sendEmail, escHtml } from "@/lib/email";

async function inviteUrl(token: string): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}/admin/login/invitacion/${token}`;
}

// Una cuenta de desarrollador solo la modifica otro desarrollador.
async function protegido(me: CurrentUser, userId: string): Promise<boolean> {
  if (me.isDeveloper) return false;
  const [t] = await db.select({ dev: users.isDeveloper }).from(users).where(eq(users.id, userId));
  return Boolean(t?.dev);
}
const SOLO_DEV = "Esta cuenta es del desarrollador y no se puede modificar desde aquí.";

const ROLES = ["admin", "agent", "viewer"] as const;

const PATH = "/admin/usuarios";

const baseSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio."),
  email: z.string().trim().toLowerCase().email("Correo inválido."),
  role: z.enum(ROLES),
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : undefined))
    .refine((v) => !v || v.replace(/\D/g, "").length >= 10, "El teléfono debe tener 10 dígitos."),
});


// Genera una contraseña temporal legible (sin caracteres ambiguos) con un sufijo fijo.
const CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function genTempPassword(len = 10): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = "";
  for (const b of bytes) out += CHARS[b % CHARS.length];
  return `${out}#7`;
}

// Quien crea la cuenta no define la contraseña: la persona la elige al abrir su invitación.
export async function createUser(
  formData: FormData
): Promise<{ inviteLink?: string; emailSent?: boolean; error?: string }> {
  const me = await requireAdmin();

  const parsed = baseSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    phone: formData.get("phone") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { name, email, role, phone } = parsed.data;

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing.length > 0) return { error: "Ya existe un usuario con ese correo." };

  const invite = newInvite();
  await db.insert(users).values({
    inviteTokenHash: invite.hash,
    inviteExpiresAt: invite.expiresAt,
    name,
    email,
    role,
    phone: phone ?? null,
    // Contraseña interna aleatoria que nadie conoce; se reemplaza al aceptar la invitación.
    passwordHash: await hashPassword(genTempPassword(24)),
    mustChangePassword: true,
  });

  const inviteLink = await inviteUrl(invite.token);
  // Se envía por correo cuando el servicio de correo esté configurado; si no, queda el enlace para compartirlo.
  const mail = await sendEmail({
    to: email,
    subject: "Invitación al panel de Mizar Credit",
    html: `
      <div style="font-family:sans-serif;font-size:15px;color:#011f5b;line-height:1.5">
        <p>Hola ${escHtml(name)}:</p>
        <p>${escHtml(me.name)} te invitó al panel de Mizar Credit. Abre este enlace para definir tu contraseña y entrar:</p>
        <p><a href="${inviteLink}" style="display:inline-block;background:#011f5b;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:600">Aceptar invitación</a></p>
        <p style="font-size:13px;color:#5b6678">El enlace es de un solo uso y vence en ${INVITE_DAYS} días.</p>
      </div>`.trim(),
  });

  revalidatePath(PATH);
  return { inviteLink, emailSent: mail.ok };
}

/** Genera un enlace nuevo de invitación (invalida el anterior). */
export async function createInviteLink(userId: string): Promise<{ inviteLink?: string; error?: string }> {
  const me = await requireAdmin();
  if (await protegido(me, userId)) return { error: SOLO_DEV };
  const invite = newInvite();
  await db.update(users).set({ inviteTokenHash: invite.hash, inviteExpiresAt: invite.expiresAt }).where(eq(users.id, userId));
  return { inviteLink: await inviteUrl(invite.token) };
}

export async function updateUser(
  userId: string,
  data: { name: string; email: string; role: UserRole; phone?: string }
): Promise<{ error?: string }> {
  const me = await requireAdmin();
  if (await protegido(me, userId)) return { error: SOLO_DEV };

  const parsed = baseSchema.safeParse(data);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { name, email, role, phone } = parsed.data;

  if (userId === me.id && role !== "admin") {
    return { error: "No puedes quitarte tu propio rol de administrador." };
  }

  const clash = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.email, email), ne(users.id, userId)));
  if (clash.length > 0) return { error: "Ya existe un usuario con ese correo." };

  await db.update(users).set({ name, email, role, phone: phone ?? null }).where(eq(users.id, userId));
  revalidatePath(PATH);
  return {};
}

export async function setUserActive(userId: string, active: boolean): Promise<void> {
  const me = await requireAdmin();
  if (userId === me.id) return; // no puedes desactivarte a ti mismo
  if (await protegido(me, userId)) return;
  await db.update(users).set({ active }).where(eq(users.id, userId));
  revalidatePath(PATH);
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const me = await requireAdmin();
  if (userId === me.id) return { error: "No puedes eliminar tu propia cuenta." };
  if (await protegido(me, userId)) return { error: SOLO_DEV };

  const assigned = await db
    .select({ id: leads.id })
    .from(leads)
    .where(eq(leads.assignedTo, userId))
    .limit(1);
  if (assigned.length > 0) {
    return { error: "Este usuario tiene leads asignados. Reasígnalos antes de eliminarlo." };
  }

  await db.delete(users).where(eq(users.id, userId));
  revalidatePath(PATH);
  return {};
}

export async function resetUserPassword(userId: string): Promise<{ tempPassword: string }> {
  const me = await requireAdmin();
  if (await protegido(me, userId)) throw new Error("forbidden");
  const tempPassword = genTempPassword();
  await db
    .update(users)
    .set({
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true,
      passwordChangedAt: new Date(), // corta las sesiones activas de ese usuario
    })
    .where(eq(users.id, userId));
  revalidatePath(PATH);
  return { tempPassword };
}
