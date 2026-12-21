import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import ReactMarkdown from "react-markdown";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { chatSessions, leads } from "@/lib/schema";
import { getCurrentUser } from "@/lib/crm-session";
import { fmtDateTime } from "@/lib/crm-format";
import { DeleteConversationButton } from "@/components/crm/DeleteConversationButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Conversación · Admin Mizar", robots: { index: false, follow: false } };

const QUAL: Record<string, string> = {
  perfil: "Perfil",
  interes: "Interés",
  ubicacion: "Ubicación",
  presupuesto: "Presupuesto",
  formaPago: "Forma de pago",
  urgencia: "Urgencia",
  propiedad: "Propiedad",
};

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

  const datos: [string, string][] = [
    ["Inició", fmtDateTime(s.createdAt)],
    ["Último mensaje", fmtDateTime(s.updatedAt)],
    ["Mensajes", String(s.messageCount)],
    ...Object.entries(s.qualification ?? {})
      .filter(([k, v]) => QUAL[k] && v)
      .map(([k, v]) => [QUAL[k], String(v)] as [string, string]),
  ];
  const { name, phone, email } = s.contact ?? {};
  const digits = (phone ?? "").replace(/\D/g, "");
  // Números de 10 dígitos se asumen de México para el enlace de WhatsApp.
  const wa = digits.length === 10 ? `52${digits}` : digits;

  return (
    <main className="container-v py-10 sm:py-14">
      <Link href="/admin/conversaciones" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink hover:text-navy">
        <ChevronLeft className="size-4" /> Conversaciones
      </Link>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-navy">
        {c.leadName ?? name ?? phone ?? email ?? "Visitante sin datos"}
      </h1>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border-2 border-line bg-white p-4 sm:p-6">
          {s.messages.length === 0 ? (
            <p className="text-[14px] text-ink">Esta conversación no tiene mensajes guardados.</p>
          ) : (
            <ol className="space-y-3">
              {s.messages.map((m, i) => {
                const user = m.role === "user";
                return (
                  <li key={i} className={`flex ${user ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed ${user ? "bg-navy text-white" : "border-2 border-line bg-surface text-navy"}`}>
                      <p className={`mb-0.5 text-[12.5px] font-semibold ${user ? "text-white/70" : "text-ink"}`}>
                        {user ? "Visitante" : "Mariana"}
                      </p>
                      <div className="space-y-2 break-words [&_li]:ml-4 [&_li]:list-disc [&_strong]:font-semibold">
                        <ReactMarkdown>{m.content}</ReactMarkdown>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <aside className="order-first h-fit rounded-2xl border-2 border-line bg-white p-5 lg:order-none">
          <h2 className="font-display text-[15px] font-semibold text-navy">Contacto</h2>
          {name || phone || email ? (
            <dl className="mt-3 space-y-2.5 text-sm">
              {name && (
                <div>
                  <dt className="text-[13px] text-ink">Nombre</dt>
                  <dd className="break-words font-medium text-navy">{name}</dd>
                </div>
              )}
              {phone && (
                <div>
                  <dt className="text-[13px] text-ink">Teléfono</dt>
                  <dd className="font-medium tabular-nums text-navy">{phone}</dd>
                </div>
              )}
              {email && (
                <div>
                  <dt className="text-[13px] text-ink">Correo</dt>
                  <dd className="break-all font-medium text-navy">
                    <a href={`mailto:${email}`} className="underline underline-offset-2">{email}</a>
                  </dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="mt-2 text-sm text-ink">El visitante no dejó datos de contacto.</p>
          )}
          {digits.length >= 10 && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              <a href={`tel:${digits}`} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-dark">
                Llamar
              </a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-lg border-2 border-line bg-white px-3 text-sm font-semibold text-navy hover:border-navy/40">
                WhatsApp
              </a>
            </div>
          )}
          {s.leadId ? (
            <Link href={`/admin/leads/${s.leadId}`} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-navy px-4 text-sm font-semibold text-white hover:bg-navy/90">
              Ver el lead
            </Link>
          ) : (
            <p className="mt-4 rounded-lg bg-surface p-3 text-[13px] leading-relaxed text-ink">
              No se registró un lead porque faltó el nombre o un medio de contacto.
            </p>
          )}

          <h2 className="mt-6 border-t-2 border-line pt-4 font-display text-[15px] font-semibold text-navy">Datos de la conversación</h2>
          <dl className="mt-3 space-y-2.5 text-sm">
            {datos.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] text-ink">{k}</dt>
                <dd className="break-words font-medium text-navy">{v}</dd>
              </div>
            ))}
            {s.sourceUrl && (
              <div>
                <dt className="text-[13px] text-ink">Página donde inició</dt>
                <dd className="break-all font-medium text-navy">
                  <Link href={s.sourceUrl} target="_blank" className="underline underline-offset-2">{s.sourceUrl}</Link>
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-5 border-t-2 border-line pt-4">
            <DeleteConversationButton id={s.id} />
          </div>
        </aside>
      </div>
    </main>
  );
}
