import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { chatSessions, leads } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { ChatThread, ConversationInfo } from "@/components/crm/ConversationView";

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
    <main className="container-v py-6 lg:flex lg:h-dvh lg:flex-col">
      <Link href="/admin/conversaciones" className="mb-1 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-ink hover:text-navy">
        <ChevronLeft className="size-4" /> Conversaciones
      </Link>
      <div className="grid overflow-hidden rounded-2xl border-2 border-navy/25 bg-white lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-h-0 flex-col">
          <ChatThread s={s} leadName={c.leadName} />
        </div>
        {/* Celular: franja compacta bajo la conversación; escritorio: columna lateral. */}
        <div className="border-t-2 border-navy/20 lg:hidden">
          <ConversationInfo s={s} franja />
        </div>
        <div className="hidden border-l-2 border-navy/20 lg:block lg:overflow-y-auto">
          <ConversationInfo s={s} />
        </div>
      </div>
    </main>
  );
}
