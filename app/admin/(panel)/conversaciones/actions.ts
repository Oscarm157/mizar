"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatSessions } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";

/** Elimina una conversación del chat (solo administradores). El lead, si existe, no se toca. */
export async function deleteConversation(id: string) {
  const me = await getCurrentUser();
  if (!me || me.role !== "admin") throw new Error("Sin permiso.");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Datos inválidos.");
  await db.delete(chatSessions).where(eq(chatSessions.id, id));
  revalidatePath("/admin/conversaciones");
  redirect("/admin/conversaciones");
}
