import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { Phone, ExternalLink } from "lucide-react";
import type { chatSessions, ChatSessionMessage } from "@/lib/schema";
import { fmtDateTime } from "@/lib/crm-format";
import ChatGraphic, { isGraphicId } from "@/components/chat/ChatGraphic";
import { DeleteConversationButton } from "@/components/crm/DeleteConversationButton";

type Session = typeof chatSessions.$inferSelect;

const QUAL: Record<string, string> = {
  perfil: "Perfil",
  interes: "Interés",
  ubicacion: "Ubicación",
  presupuesto: "Presupuesto",
  formaPago: "Forma de pago",
  urgencia: "Urgencia",
  propiedad: "Propiedad",
};

/** Nombre legible de la página donde inició la conversación. */
export function paginaLabel(url: string | null) {
  if (!url) return "";
  return url === "/" ? "Inicio" : url;
}

/** 10 dígitos → "664 000 0000"; 12 con lada 52 → "+52 664 000 0000"; lo demás se deja igual. */
export function fmtTel(t?: string | null) {
  const d = (t ?? "").replace(/\D/g, "");
  const f = (x: string) => `${x.slice(0, 3)} ${x.slice(3, 6)} ${x.slice(6)}`;
  if (d.length === 10) return f(d);
  // Con lada de país de México: "+52 664 731 2695".
  if (d.length === 12 && d.startsWith("52")) return `+52 ${f(d.slice(2))}`;
  return t ?? "";
}

export function nombreDe(s: Session, leadName?: string | null) {
  return leadName ?? s.contact?.name ?? (s.contact?.phone ? fmtTel(s.contact.phone) : null) ?? s.contact?.email ?? "Visitante sin datos";
}

/** Etiqueta de estado: se distingue de un vistazo si la conversación llegó a ser lead. */
export function EstadoPill({ s }: { s: Session }) {
  const medio = s.contact?.phone || s.contact?.email;
  const base = "inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[12px] font-semibold text-white";
  if (s.leadId) return <span className={`${base} bg-emerald-600`}>Lead registrado</span>;
  // Dejó nombre y contacto pero no quedó como lead: es la que conviene atender.
  if (medio && s.contact?.name) return <span className={`${base} bg-accent`}>Por registrar</span>;
  if (medio || s.contact?.name)
    return <span className={`${base} bg-slate-700`}>{s.contact?.name ? "Falta el contacto" : "Falta el nombre"}</span>;
  return <span className={`${base} bg-slate-500`}>No dejó datos</span>;
}

/** Mensajes en burbujas, con las fichas y gráficos que Mariana mostró. */
export function ChatMessages({ messages }: { messages: ChatSessionMessage[] }) {
  return (
        <ol className="mx-auto max-w-[760px] space-y-2 px-4 py-4">
          {messages.length === 0 && <li className="text-sm text-ink">Esta conversación no tiene mensajes guardados.</li>}
          {messages.map((m, i) => {
            const user = m.role === "user";
            const sameAsPrev = i > 0 && messages[i - 1].role === m.role;
            return (
              <li key={i} className={`flex items-end gap-2 ${user ? "justify-end" : "justify-start"} ${sameAsPrev ? "" : "pt-1.5"}`}>
                {!user &&
                  (sameAsPrev ? (
                    <span className="size-7 shrink-0" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src="/img/marca/mariana.webp" alt="Mariana" width={28} height={28} className="size-7 shrink-0 self-start rounded-full object-cover" />
                  ))}
                <div
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                    user ? "rounded-br-md bg-navy text-white" : "rounded-tl-md border border-navy/20 bg-white text-navy"
                  }`}
                >
                  {m.content && (
                    <div className="space-y-1.5 break-words [&_li]:ml-4 [&_li]:list-disc [&_strong]:font-semibold">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  )}
                  {m.graphic && isGraphicId(m.graphic) && (
                    <div className="mt-2 max-w-[340px]">
                      <ChatGraphic id={m.graphic} />
                    </div>
                  )}
                  {m.properties && m.properties.length > 0 && (
                    <div className="mt-2">
                      <p className="text-[12px] font-semibold text-ink">Propiedades que le mostró</p>
                      <ul className="mt-1.5 grid gap-2 sm:grid-cols-2">
                        {m.properties.map((c) => (
                          <li key={c.slug}>
                            <Link href={`/propiedades/${c.slug}`} target="_blank" className="flex gap-2.5 rounded-xl border border-navy/20 bg-white p-2 hover:border-navy/50">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={c.image} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                              <span className="min-w-0 text-[12.5px] leading-snug">
                                <span className="block truncate font-semibold text-navy">{c.title}</span>
                                <span className="block truncate text-ink">{c.place}</span>
                                <span className="block font-semibold tabular-nums text-navy">{c.price}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          {/* Solo pasa en conversaciones migradas: se guardaron al registrar el lead, antes de la respuesta final. */}
          {messages.length > 0 && messages[messages.length - 1].role === "user" && (
            <li className="pt-2 text-center text-[12.5px] text-ink">
              Conversación anterior a esta sección: la respuesta final de Mariana no quedó guardada.
            </li>
          )}
        </ol>
  );
}

/** Encabezado con acciones + mensajes. El alto y el scroll los pone quien lo usa. */
export function ChatThread({ s, leadName }: { s: Session; leadName?: string | null }) {
  const { phone } = s.contact ?? {};
  const digits = (phone ?? "").replace(/\D/g, "");
  // Números de 10 dígitos se asumen de México para el enlace de WhatsApp.
  const wa = digits.length === 10 ? `52${digits}` : digits;
  const btn = "inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold sm:h-9 sm:flex-none";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b-2 border-navy/20 px-4 py-3">
        <div className="flex min-w-[12rem] flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
          <p className="font-display text-[16px] font-semibold leading-tight text-navy">{nombreDe(s, leadName)}</p>
          <EstadoPill s={s} />
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto empty:hidden">
          {digits.length >= 10 && (
            <>
              <span className="hidden text-[13px] font-semibold tabular-nums text-navy xl:inline">{fmtTel(digits)}</span>
              <a href={`tel:${digits}`} className={`${btn} border-2 border-navy/25 bg-white text-navy hover:border-navy/50`}>
                <Phone className="size-3.5" /> Llamar
              </a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#128C4B] text-white hover:bg-[#0f7a41]`}>
                Enviar WhatsApp
              </a>
            </>
          )}
          {s.leadId && (
            <Link href={`/admin/leads/${s.leadId}`} className={`${btn} bg-navy text-white hover:bg-navy/90`}>
              Ver el lead <ExternalLink className="size-3.5" />
            </Link>
          )}
        </div>
      </header>

      <div className="min-h-0 flex-1 bg-surface/60 lg:overflow-y-auto">
        <ChatMessages messages={s.messages} />
      </div>
    </div>
  );
}

/**
 * Contacto y datos que Mariana alcanzó a obtener.
 * `franja`: versión compacta en rejilla (celular y tablet), para no quitarle alto al chat.
 */
export function ConversationInfo({ s, franja = false }: { s: Session; franja?: boolean }) {
  const { name, phone, email } = s.contact ?? {};
  const mismoMomento = fmtDateTime(s.createdAt) === fmtDateTime(s.updatedAt);
  const filas: [string, React.ReactNode][] = [
    ...(phone ? ([["Teléfono", <span key="t" className="tabular-nums">{fmtTel(phone)}</span>]] as [string, React.ReactNode][]) : []),
    ...(email
      ? ([["Correo", <a key="c" href={`mailto:${email}`} className="break-all underline underline-offset-2">{email}</a>]] as [string, React.ReactNode][])
      : []),
    ...Object.entries(s.qualification ?? {})
      .filter(([k, v]) => QUAL[k] && v)
      .map(([k, v]) => [QUAL[k], String(v)] as [string, React.ReactNode]),
    ...(s.sourceUrl
      ? ([[
          "Página donde inició",
          <Link key="p" href={s.sourceUrl} target="_blank" className="break-all underline underline-offset-2">{paginaLabel(s.sourceUrl)}</Link>,
        ]] as [string, React.ReactNode][])
      : []),
    ["Inició", fmtDateTime(s.createdAt)],
    ...(mismoMomento ? [] : ([["Último mensaje", fmtDateTime(s.updatedAt)]] as [string, React.ReactNode][])),
    ["Mensajes", String(s.messageCount)],
  ];
  const falta =
    !s.leadId && !(name && (phone || email)) ? (
      <p className="text-[13px] leading-relaxed text-ink">
        {!name && !phone && !email
          ? "El visitante no dejó datos de contacto."
          : "No se registró como lead porque faltó el nombre o un medio de contacto."}
      </p>
    ) : null;

  if (franja)
    return (
      <div className="px-4 py-3">
        {falta && <div className="mb-2">{falta}</div>}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13.5px] sm:grid-cols-4">
          {filas.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[12.5px] text-ink">{k}</dt>
              <dd className="break-words font-medium text-navy">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-1.5">
          <DeleteConversationButton id={s.id} />
        </div>
      </div>
    );

  return (
    <div className="flex h-full flex-col p-4">
      <h2 className="font-display text-[14px] font-semibold text-navy">Datos de la conversación</h2>
      {falta && <div className="mt-2">{falta}</div>}
      <dl className="mt-1 divide-y divide-navy/15 text-sm">
        {filas.map(([k, v]) => (
          <div key={k} className="py-2">
            <dt className="text-[12.5px] text-ink">{k}</dt>
            <dd className="break-words font-medium text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-auto pt-3">
        <DeleteConversationButton id={s.id} />
      </div>
    </div>
  );
}
