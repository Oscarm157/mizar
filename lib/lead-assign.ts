// Automatizaciones al entrar un lead del sitio: a quién se asigna y la tarea de primer contacto.
import { and, count, eq, inArray, notInArray } from "drizzle-orm";
import { db } from "./db";
import { leads, properties, users } from "./schema";
import { getCrmConfig, saveCrmConfig, type CrmConfig } from "./crm-config";

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export type Asignacion = {
  userId: string | null;
  nombre: string | null;
  email: string | null;
  /** Texto para el historial del lead. */
  motivo: string | null;
  tarea: CrmConfig["tareaAuto"];
  /** Si se manda el correo de lead nuevo. */
  avisar: boolean;
};

export async function asignarLeadNuevo(input: { ubicacion?: string | null; propertyId?: string | null }): Promise<Asignacion> {
  const cfg = await getCrmConfig();
  const sin: Asignacion = { userId: null, nombre: null, email: null, motivo: null, tarea: cfg.tareaAuto, avisar: cfg.avisoLead };
  try {
    // Solo reciben leads cuentas activas que pueden trabajarlos (ni lectores ni el desarrollador).
    const equipo = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(users)
      .where(and(eq(users.active, true), eq(users.isDeveloper, false), inArray(users.role, ["admin", "agent"])));
    const porId = new Map(equipo.map((u) => [u.id, u]));
    const con = (id: string, motivo: string): Asignacion => {
      const u = porId.get(id)!;
      return { userId: u.id, nombre: u.name, email: u.email, motivo, tarea: cfg.tareaAuto, avisar: cfg.avisoLead };
    };

    // 1) Reglas por zona: comparan contra la ubicación que dio el lead y la propiedad que consultó.
    if (cfg.zonas.some((z) => z.activa)) {
      let texto = input.ubicacion ?? "";
      if (input.propertyId) {
        const [p] = await db
          .select({ estado: properties.estado, city: properties.city, zona: properties.zona, title: properties.title })
          .from(properties)
          .where(eq(properties.id, input.propertyId));
        if (p) texto += ` ${p.estado.replace(/-/g, " ")} ${p.city} ${p.zona ?? ""} ${p.title}`;
      }
      const t = plano(texto);
      for (const z of cfg.zonas) {
        if (!z.activa || !porId.has(z.userId)) continue;
        const claves = z.texto.split(",").map((x) => plano(x.trim())).filter(Boolean);
        const hit = claves.find((c) => t.includes(c));
        if (hit) return con(z.userId, `regla de zona "${z.texto}"`);
      }
    }

    // 2) Reparto general.
    const { modo, personaId, participantes, ultimoTurno } = cfg.asignacion;
    if (modo === "manual") return sin;
    if (modo === "persona") return personaId && porId.has(personaId) ? con(personaId, "todos los leads llegan primero a esta persona") : sin;

    const lista = participantes.filter((id) => porId.has(id));
    if (!lista.length) return sin;

    if (modo === "aleatorio") return con(lista[Math.floor(Math.random() * lista.length)], "reparto al azar");

    if (modo === "turnos") {
      const i = ultimoTurno ? lista.indexOf(ultimoTurno) : -1;
      const sig = lista[(i + 1) % lista.length];
      await saveCrmConfig({ ...cfg, asignacion: { ...cfg.asignacion, ultimoTurno: sig } });
      return con(sig, "reparto por turnos");
    }

    // equilibrado: quien tenga menos leads abiertos.
    const cargas = await db
      .select({ id: leads.assignedTo, n: count() })
      .from(leads)
      .where(and(inArray(leads.assignedTo, lista), notInArray(leads.status, ["won", "lost"])))
      .groupBy(leads.assignedTo);
    const carga = new Map(cargas.map((c) => [c.id, Number(c.n)]));
    const menor = [...lista].sort((a, b) => (carga.get(a) ?? 0) - (carga.get(b) ?? 0))[0];
    return con(menor, "reparto equilibrado");
  } catch (e) {
    console.error("asignarLeadNuevo falló; el lead queda sin asignar", e);
    return sin;
  }
}
