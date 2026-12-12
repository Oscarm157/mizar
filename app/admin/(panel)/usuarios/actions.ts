"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { users, leads, type UserRole } from "@/lib/schema";
import { hashPassword } from "@/lib/crm-auth";
import { requireAdmin } from "@/lib/crm-session";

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

const createSchema = baseSchema.extend({
  password: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.length >= 8, "La contraseña debe tener al menos 8 caracteres."),
});

// Genera una contraseña temporal legible (sin caracteres ambiguos) con un sufijo fijo.
const CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function genTempPassword(len = 10): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let out = "";
  for (const b of bytes) out += CHARS[b % CHARS.length];
  return `${out}#7`;
}

export async function createUser(
  formData: FormData
): Promise<{ tempPassword?: string; error?: string }> {
  await requireAdmin();

  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    phone: formData.get("phone") || undefined,
    password: formData.get("password") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const { name, email, role, phone, password } = parsed.data;

  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing.length > 0) return { error: "Ya existe un usuario con ese correo." };

  const tempPassword = password && password.length >= 8 ? password : genTempPassword();
  await db.insert(users).values({
    name,
    email,
    role,
    phone: phone ?? null,
    passwordHash: await hashPassword(tempPassword),
    mustChangePassword: true,
  });

  revalidatePath(PATH);
  return { tempPassword };
}

export async function updateUser(
  userId: string,
  data: { name: string; email: string; role: UserRole; phone?: string }
): Promise<{ error?: string }> {
  const me = await requireAdmin();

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
  await db.update(users).set({ active }).where(eq(users.id, userId));
  revalidatePath(PATH);
}

export async function deleteUser(userId: string): Promise<{ error?: string }> {
  const me = await requireAdmin();
  if (userId === me.id) return { error: "No puedes eliminar tu propia cuenta." };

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
  await requireAdmin();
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
