import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { chatSessions, type ChatSessionMessage, type LeadQualification } from "@/lib/schema";

const clean = (o: Record<string, string>) => (Object.keys(o).length ? o : null);

/** Guarda (o actualiza) la conversación completa al terminar cada respuesta del asistente. */
export async function saveChatSession(input: {
  id: string;
  messages: ChatSessionMessage[];
  contact: Record<string, string>;
  qualification: Record<string, string>;
  sourceUrl?: string;
}) {
  const row = {
    messages: input.messages,
    messageCount: input.messages.length,
    contact: clean(input.contact),
    qualification: clean(input.qualification) as LeadQualification | null,
  };
  await db
    .insert(chatSessions)
    .values({ id: input.id, ...row, sourceUrl: input.sourceUrl ?? null })
    .onConflictDoUpdate({ target: chatSessions.id, set: { ...row, updatedAt: sql`now()` } });
}

/**
 * Liga la conversación con su lead. El lead se guarda a media respuesta, antes
 * de que exista el registro de la conversación, así que aquí se crea si falta.
 */
export async function linkChatSession(id: string, leadId: string, transcript: ChatSessionMessage[]) {
  await db
    .insert(chatSessions)
    .values({ id, leadId, messages: transcript, messageCount: transcript.length })
    .onConflictDoUpdate({ target: chatSessions.id, set: { leadId } });
}
