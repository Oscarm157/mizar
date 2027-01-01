import { redirect } from "next/navigation";
import { getActiveUsers, getLeads, getPendingTasks, getUsersBasic } from "@/lib/crm-data";
import { getCurrentUser } from "@/lib/crm-session";
import { canEditLead, canViewAllLeads, isReadOnly } from "@/lib/crm-permissions";
import { ACTIVITY_TYPE_LABELS, dueState } from "@/lib/crm-status";
import { fmtDiaMes, fmtVence } from "@/lib/crm-format";
import { canalOf } from "@/lib/lead-channel";
import { Kanban, type KanbanLead } from "@/components/crm/Kanban";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kanban · Admin Mizar", robots: { index: false, follow: false } };

const MAX = 500;

export default async function KanbanPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");

  const viewer = { id: me.id, role: me.role };
  const [{ rows, total }, usuarios, asesores, tareas] = await Promise.all([
    getLeads(viewer, { pageSize: MAX }),
    getUsersBasic(),
    getActiveUsers(),
    getPendingTasks(viewer),
  ]);
  const nombre = new Map(usuarios.map((u) => [u.id, u.name]));
  // Vienen de la más urgente a la más lejana: la primera de cada lead es la que toca.
  const siguiente = new Map<string, (typeof tareas)[number]>();
  for (const t of tareas) if (!siguiente.has(t.leadId)) siguiente.set(t.leadId, t);

  // Las fechas van ya escritas en hora de Tijuana para que no dependan del navegador.
  const leads: KanbanLead[] = rows.map((l) => {
    const t = siguiente.get(l.id);
    const q = l.qualification ?? {};
    return {
      id: l.id,
      name: l.name ?? "Sin nombre",
      phone: l.phone,
      email: l.email,
      status: l.status,
      assignedTo: l.assignedTo,
      ownerName: l.assignedTo ? nombre.get(l.assignedTo) ?? null : null,
      busca: q.propiedad || q.interes || q.ubicacion || null,
      presupuesto: q.presupuesto || null,
      resumen: q.resumen || q.mensaje || null,
      canal: canalOf(l),
      creado: fmtDiaMes(l.createdAt),
      cerrado: l.closedAt ? fmtDiaMes(l.closedAt) : null,
      editable: canEditLead(viewer, l),
      tarea: t?.dueAt
        ? {
            accion: t.type === "tarea_pendiente" && t.note ? t.note : ACTIVITY_TYPE_LABELS[t.type].toLowerCase(),
            nota: t.note,
            cuando: fmtVence(t.dueAt),
            corto: fmtVence(t.dueAt, true),
            estado: dueState(t.dueAt),
          }
        : null,
    };
  });

  return (
    <Kanban
      leads={leads}
      asesores={asesores}
      verTodos={canViewAllLeads(me.role)}
      soloLectura={isReadOnly(me.role)}
      asigna={me.role === "admin"}
      faltan={Math.max(0, total - rows.length)}
    />
  );
}
