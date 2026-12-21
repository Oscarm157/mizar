import { ChatMessages } from "@/components/crm/ConversationView";
import { chatSessions, type ChatSessionMessage } from "@/lib/schema";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, desc } from "drizzle-orm";
import { Mail, Phone, CalendarClock, Lock, ChevronLeft, MessageSquare, MessageCircle, Paperclip } from "lucide-react";
import { db } from "@/lib/db";
import { leadFiles } from "@/lib/schema";
import { getLead, getComments, getEvents, getActivities, getActiveUsers, getUsersBasic } from "@/lib/crm-data";
import { getCurrentUser } from "@/lib/crm-session";
import { canEditLead, isReadOnly } from "@/lib/crm-permissions";
import { fmtDateTime } from "@/lib/crm-format";
import { StatusControl } from "@/components/crm/StatusControl";
import { OwnerControl } from "@/components/crm/OwnerControl";
import { SourceBadge, initials } from "@/components/crm/status";
import { canalOf } from "@/lib/lead-channel";
import { LeadDetailsForm } from "@/components/crm/LeadDetailsForm";
import { Activity } from "@/components/crm/Activity";
import { Files } from "@/components/crm/Files";
import { SectionHead } from "@/components/crm/SectionHead";
import { DeleteLeadButton } from "@/components/crm/DeleteLeadButton";
import { addLeadComment, addLeadActivity, completeLeadActivity, updateLeadDetails } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Lead · Admin Mizar", robots: { index: false, follow: false } };

const mxn = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

export default async function LeadDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await getCurrentUser();
  if (!viewer) notFound();

  const lead = await getLead(id, viewer);
  if (!lead) notFound();

  const [comments, events, activities, usersList, files] = await Promise.all([
    getComments(id),
    getEvents(id),
    getActivities(id),
    getActiveUsers(),
    db.select().from(leadFiles).where(eq(leadFiles.leadId, id)).orderBy(desc(leadFiles.createdAt)),
  ]);

  // Conversación con Mariana: la sesión guardada o, si no existe, la transcripción
  // que quedó como nota al crear el lead. Esa nota ya no se repite en la bitácora.
  const PREFIJO = "Conversación con el asistente:";
  const [chat] = await db
    .select({ id: chatSessions.id, messages: chatSessions.messages })
    .from(chatSessions)
    .where(eq(chatSessions.leadId, id))
    .orderBy(desc(chatSessions.updatedAt))
    .limit(1);
  const nota = comments.find((c) => c.body.startsWith(PREFIJO));
  const chatMessages: ChatSessionMessage[] =
    chat?.messages.length
      ? chat.messages
      : nota
        ? nota.body
            .slice(PREFIJO.length)
            .split(/\n\n(?=(?:Visitante|Asistente): )/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((t) => ({
              role: t.startsWith("Visitante: ") ? ("user" as const) : ("assistant" as const),
              content: t.replace(/^(?:Visitante|Asistente): /, ""),
            }))
        : [];
  const notas = chatMessages.length ? comments.filter((c) => !c.body.startsWith(PREFIJO)) : comments;

  const canEdit = canEditLead(viewer, lead);
  const editable = canEdit && !isReadOnly(viewer.role);

  const addComment = addLeadComment.bind(null, lead.id);
  const addActivity = addLeadActivity.bind(null, lead.id);
  const saveDetails = updateLeadDetails.bind(null, lead.id);

  // Asegura que el responsable actual aparezca aunque esté desactivado.
  let ownerUsers = usersList;
  if (lead.assignedTo && !usersList.some((u) => u.id === lead.assignedTo)) {
    const all = await getUsersBasic();
    const owner = all.find((u) => u.id === lead.assignedTo);
    if (owner) ownerUsers = [...usersList, owner];
  }
  const ownerName = lead.assignedTo
    ? ownerUsers.find((u) => u.id === lead.assignedTo)?.name ?? "Asignado"
    : null;

  const facts: { label: string; value: React.ReactNode }[] = [
    {
      label: "Valor estimado",
      value:
        lead.valueAmount != null ? (
          <span className="tabular-nums text-brand">{mxn.format(lead.valueAmount)}</span>
        ) : (
          <span className="text-ink/50">Sin definir</span>
        ),
    },
    { label: "Responsable", value: ownerName ?? <span className="text-ink/50">Sin asignar</span> },
    {
      label: "Interés",
      value: lead.qualification?.interes ?? <span className="text-ink/50">Sin definir</span>,
    },
    { label: "Origen", value: <SourceBadge source={lead.source} canal={canalOf(lead)} /> },
    ...(lead.utmCampaign
      ? [{ label: "Campaña", value: <span className="break-all">{lead.utmCampaign}</span> }]
      : []),
  ];

  // WhatsApp directo al lead; a 10 dígitos se les antepone la lada de México.
  const phoneDigits = (lead.phone ?? "").replace(/\D/g, "");
  const waHref = phoneDigits.length >= 10
    ? `https://wa.me/${phoneDigits.length === 10 ? "52" + phoneDigits : phoneDigits}?text=${encodeURIComponent(
        `Hola ${lead.name?.split(" ")[0] ?? ""}, te escribo de Mizar Credit.`
      )}`
    : null;

  return (
    <main className="container-v py-8 sm:py-12">
      <Link
        href="/admin/leads"
        className="inline-flex items-center gap-1 text-[13px] font-medium text-ink transition-colors hover:text-navy"
      >
        <ChevronLeft className="size-4" strokeWidth={2} />
        Leads
      </Link>

      {/* Cabecera del registro */}
      <header className="panel-card mt-4 p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <span
              aria-hidden
              className="hidden size-12 shrink-0 place-items-center rounded-xl bg-brand-light text-[15px] font-semibold text-brand sm:grid"
            >
              {initials(lead.name)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-navy">
                  {lead.name ?? "Sin nombre"}
                </h1>
                <SourceBadge source={lead.source} canal={canalOf(lead)} />
                {!editable && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[12px] font-medium text-ink">
                    <Lock className="size-3" strokeWidth={2} />
                    Solo lectura
                  </span>
                )}
              </div>
              <dl className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-ink">
                {lead.email && (
                  <a
                    href={`mailto:${lead.email}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-navy"
                  >
                    <Mail className="size-4 shrink-0 text-ink/60" strokeWidth={1.75} />
                    <span className="truncate">{lead.email}</span>
                  </a>
                )}
                {lead.phone && (
                  <a
                    href={`tel:${lead.phone}`}
                    className="inline-flex items-center gap-1.5 transition-colors hover:text-navy"
                  >
                    <Phone className="size-4 shrink-0 text-ink/60" strokeWidth={1.75} />
                    <span className="tabular-nums">{lead.phone}</span>
                  </a>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="size-4 shrink-0 text-ink/60" strokeWidth={1.75} />
                  Recibido <span className="tabular-nums">{fmtDateTime(lead.createdAt)}</span>
                </span>
              </dl>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto lg:justify-end">
            {waHref && (
              <div className="flex gap-2">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-[#1f9d55] px-4 text-[13.5px] font-semibold text-white hover:bg-[#188046] sm:flex-none"
                >
                  <MessageCircle className="size-4" strokeWidth={2} />
                  WhatsApp
                </a>
                <a
                  href={`tel:${lead.phone}`}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[13.5px] font-semibold text-navy hover:border-navy/30 sm:flex-none"
                >
                  <Phone className="size-4" strokeWidth={2} />
                  Llamar
                </a>
              </div>
            )}
            <OwnerControl
              leadId={lead.id}
              assignedTo={lead.assignedTo}
              users={ownerUsers}
              viewerRole={viewer.role}
              ownerName={ownerName}
            />
            <div className="flex gap-2 [&>*:first-child]:min-w-0 [&>*:first-child]:flex-1">
              <StatusControl leadId={lead.id} status={lead.status} editable={editable} />
              {viewer.role === "admin" && <DeleteLeadButton id={lead.id} />}
            </div>
          </div>
        </div>
      </header>

      {/* Datos clave */}
      <div className="panel-card mt-4 overflow-hidden">
        {/* flex-wrap: las celdas se reparten el ancho y no quedan huecos sueltos */}
        <dl className="flex flex-wrap gap-px bg-[#cdd6e6]">
          {facts.map((it, i) => (
            <div key={i} className="min-w-[9.5rem] flex-1 basis-[9.5rem] bg-white px-4 py-3.5">
              <dt className="mb-1 text-[12px] font-medium text-ink">
                {it.label}
              </dt>
              <dd className="flex min-h-[20px] items-center text-[13.5px] font-semibold text-navy">
                {it.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          {chatMessages.length > 0 && (
            <section className="panel-card overflow-hidden">
              <details open className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                  <span className="font-display text-[15px] font-semibold text-navy">
                    Conversación con Mariana (bot de IA)
                    <span className="ml-2 font-sans text-[12.5px] font-normal text-ink">{chatMessages.length} mensajes</span>
                  </span>
                  <span className="text-[13px] font-semibold text-navy underline underline-offset-2 group-open:hidden">Ver</span>
                  <span className="hidden text-[13px] font-semibold text-navy underline underline-offset-2 group-open:inline">Ocultar</span>
                </summary>
                <div className="max-h-[520px] overflow-y-auto border-t-2 border-navy/15 bg-surface/60">
                  <ChatMessages messages={chatMessages} />
                </div>
              </details>
            </section>
          )}
          <section className="panel-card p-5">
            <SectionHead icon={MessageSquare} title="Actividad y notas" />
            <Activity
              events={events}
              comments={notas}
              activities={activities}
              editable={editable}
              addComment={addComment}
              addActivity={addActivity}
              completeActivity={completeLeadActivity}
            />
          </section>

        </div>

        {/* Archivos vive aquí, bajo contacto y clasificación: al final de la
            columna larga quedaba fuera de vista. Sin sticky: con varios
            archivos la pila se saldría de la pantalla. */}
        <div className="space-y-5">
          <div className="panel-card p-5">
            <LeadDetailsForm
              action={saveDetails}
              editable={editable}
              lead={{
                name: lead.name,
                email: lead.email,
                phone: lead.phone,
                source: lead.source,
                qualification: lead.qualification,
                valueAmount: lead.valueAmount,
              }}
            />
          </div>

          <section className="panel-card p-5">
            <SectionHead icon={Paperclip} title="Archivos" />
            <Files
              leadId={lead.id}
              editable={editable}
              files={files.map((f) => ({
                id: f.id,
                name: f.name,
                url: f.url,
                contentType: f.contentType,
                size: f.size,
              }))}
            />
          </section>
        </div>
      </div>
    </main>
  );
}
