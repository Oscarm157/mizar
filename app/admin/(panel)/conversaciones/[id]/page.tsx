import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { chatSessions, leads } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { ConversationView } from "@/components/crm/ConversationView";

export const dynamic = "force-dynamic";
export const metadata = { title: "Conversación · Admin Mizar", robots: { index: false, follow: false } };

export default async function Conversacion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (me.role !== "admin") redirect("/admin");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [c] = await db
    .select({ s: chatSessions, leadName: leads.name })
    .from(chatSessions)
    .leftJoin(leads, eq(chatSessions.leadId, leads.id))
    .where(eq(chatSessions.id, id))
    .limit(1);
  if (!c) notFound();
  const s = c.s;

  return (
    <main className="container-v py-10 sm:py-14">
      <Link href="/admin/conversaciones" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:text-navy">
        <ChevronLeft className="size-4" /> Conversaciones
      </Link>
      <h1 className="mt-3 mb-6 font-display text-3xl font-semibold tracking-tight text-navy">
        {c.leadName ?? s.contact?.name ?? s.contact?.phone ?? s.contact?.email ?? "Visitante sin datos"}
      </h1>
      <ConversationView s={s} />
    </main>
  );
}
