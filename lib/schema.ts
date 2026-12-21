import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  integer,
  boolean,
  index,
} from "drizzle-orm/pg-core";
// import type: se borra en build, no carga el módulo de catálogo en runtime ni en drizzle-kit.
import type { Categoria, TipoInmueble, Moneda } from "@/components/propiedades/data";

export type UserRole = "admin" | "agent" | "viewer";

export type LeadSource = "form" | "chat" | "manual";

export type LeadStatus =
  | "new"
  | "contacted"
  | "following_up"
  | "proposal"
  | "won"
  | "lost";

export type ArticleStatus = "draft" | "published";

export type PropertyStatus = "draft" | "published";

export type ActivityType =
  | "llamada"
  | "correo_enviado"
  | "cotizacion_enviada"
  | "seguimiento"
  | "reunion_agendada"
  | "visita_programada"
  | "tarea_pendiente";

// Datos cualitativos del lead capturados en el formulario público.
export type LeadQualification = {
  perfil?: string; // inversionista, broker, para vivir
  interes?: string; // qué busca: lote, terreno, entrega inmediata, cesión
  ubicacion?: string;
  presupuesto?: string;
  formaPago?: string; // contado o financiado
  urgencia?: string;
  propiedad?: string;
  empresa?: string;
  mensaje?: string;
  resumen?: string; // resumen de la conversación del chatbot
};

// ---- Usuarios del panel (single-tenant: sin clientId) ----
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  // WhatsApp/teléfono del asesor: se muestra en las fichas que tenga asignadas.
  phone: text("phone"),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<UserRole>().default("viewer").notNull(),
  active: boolean("active").default(true).notNull(),
  mustChangePassword: boolean("must_change_password").default(false).notNull(),
  // Sesiones emitidas antes de este momento se invalidan (al cambiar contraseña).
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }),
  // Desarrollador: mismo alcance que un administrador; los demás no pueden editarlo ni borrarlo.
  isDeveloper: boolean("is_developer").default(false).notNull(),
  // Invitación: enlace de un solo uso para que la persona defina su contraseña.
  inviteTokenHash: text("invite_token_hash"),
  inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ---- Propiedades Mizar ----
// `categoria` es la pestaña del sitio donde vive (entregas inmediatas, desarrollos,
// terrenos, compra-venta, cesiones). Los campos específicos son opcionales: la
// ficha solo pinta los que vienen llenos.
export const properties = pgTable(
  "properties",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    status: text("status").$type<PropertyStatus>().default("published").notNull(),
    categoria: text("categoria").$type<Categoria>().notNull(),
    tipo: text("tipo").$type<TipoInmueble>().notNull(),
    title: text("title").notNull(),
    // Estado por slug (ver lib/mexicoStates.ts) y ciudad/zona en texto libre.
    estado: text("estado").notNull(),
    city: text("city").notNull(),
    zona: text("zona"),
    desarrollo: text("desarrollo"),
    manzana: text("manzana"),
    lote: text("lote"),
    terrenoM2: integer("terreno_m2"),
    construccionM2: integer("construccion_m2"),
    recamaras: integer("recamaras"),
    banos: text("banos"),
    estacionamientos: integer("estacionamientos"),
    moneda: text("moneda").$type<Moneda>().default("MXN").notNull(),
    // Precios en unidades completas (pesos o dólares), sin centavos.
    precio: integer("precio"),
    precioM2: integer("precio_m2"),
    valorEstimado: integer("valor_estimado"),
    descuentoPct: integer("descuento_pct"),
    financiamiento: boolean("financiamiento").default(false).notNull(),
    enganchePct: integer("enganche_pct"),
    plazoMeses: integer("plazo_meses"),
    plusvaliaPct: integer("plusvalia_pct"),
    etapaLegal: text("etapa_legal"),
    destacado: boolean("destacado").default(false).notNull(),
    sort: integer("sort").default(0).notNull(),
    image: text("image").notNull(),
    description: text("description"),
    features: jsonb("features").$type<string[]>(),
    mapUrl: text("map_url"),
    // exacto | zona | oculto. Vacío = según categoría (cesiones: zona).
    mapMode: text("map_mode").$type<"exacto" | "zona" | "oculto">(),
    mapRadiusM: integer("map_radius_m"),
    videoUrl: text("video_url"),
    brochureName: text("brochure_name"),
    brochureUrl: text("brochure_url"),
    // Asesor = usuario del CRM (equipo ilimitado). Sus leads de la ficha le llegan a él.
    advisorId: uuid("advisor_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("properties_categoria_idx").on(t.categoria),
    index("properties_estado_idx").on(t.estado),
  ]
);

// ---- Vitrina de los 32 estados ----
// El contador lo escribe el equipo a mano (no se calcula), y cada estado se
// prende o apaga en el sitio sin borrar nada.
export const estados = pgTable("estados", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  active: boolean("active").default(true).notNull(),
  contador: integer("contador").default(0).notNull(),
  image: text("image"),
  intro: text("intro"),
  sort: integer("sort").default(0).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ---- Galería de fotos por propiedad ----
export const propertyPhotos = pgTable("property_photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  pathname: text("pathname"),
  caption: text("caption"),
  isCover: boolean("is_cover").default(false).notNull(),
  sort: integer("sort").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ---- Leads del sitio ----
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    source: text("source").$type<LeadSource>().default("form").notNull(),
    status: text("status").$type<LeadStatus>().default("new").notNull(),
    qualification: jsonb("qualification").$type<LeadQualification>(),
    propertyId: uuid("property_id").references(() => properties.id, { onDelete: "set null" }),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    utmSource: text("utm_source"),
    utmCampaign: text("utm_campaign"),
    utmMedium: text("utm_medium"),
    valueAmount: integer("value_amount"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("leads_status_idx").on(t.status),
    index("leads_assigned_to_idx").on(t.assignedTo),
  ]
);

// ---- Conversaciones del chat (Mariana) ----
// Se guarda cada conversación desde el primer mensaje, deje o no sus datos el
// visitante. El id lo genera el navegador; lead_id se llena si llega a ser lead.
/** Ficha de propiedad tal como se le mostró al visitante en el chat. */
export type ChatSessionCard = { slug: string; title: string; place: string; price: string; image: string };
export type ChatSessionMessage = {
  role: "user" | "assistant";
  content: string;
  /** Fichas y gráfico que acompañaron la respuesta de Mariana. */
  properties?: ChatSessionCard[];
  graphic?: string;
};
export const chatSessions = pgTable(
  "chat_sessions",
  {
    id: uuid("id").primaryKey(),
    messages: jsonb("messages").$type<ChatSessionMessage[]>().default([]).notNull(),
    messageCount: integer("message_count").default(0).notNull(),
    leadId: uuid("lead_id").references(() => leads.id, { onDelete: "set null" }),
    // Datos que el visitante alcanzó a dar aunque no se haya creado el lead.
    contact: jsonb("contact").$type<{ name?: string; email?: string; phone?: string }>(),
    qualification: jsonb("qualification").$type<LeadQualification>(),
    sourceUrl: text("source_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("chat_sessions_updated_idx").on(t.updatedAt)]
);

export const leadComments = pgTable("lead_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const leadEvents = pgTable("lead_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  kind: text("kind").notNull(),
  detail: text("detail").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ---- Actividades accionables sobre un lead (llamada, correo, reunión, tarea...) ----
// Distinto de lead_events (log automático del sistema): esto lo crea el usuario a mano
// y puede tener fecha programada (dueAt) y marcarse como completado.
export const leadActivities = pgTable(
  "lead_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => leads.id, { onDelete: "cascade" }),
    type: text("type").$type<ActivityType>().notNull(),
    note: text("note"),
    dueAt: timestamp("due_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  },
  (t) => [
    index("lead_activities_lead_id_idx").on(t.leadId),
    index("lead_activities_due_at_idx").on(t.dueAt),
  ]
);

export const leadFiles = pgTable("lead_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  leadId: uuid("lead_id")
    .notNull()
    .references(() => leads.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  url: text("url").notNull(),
  pathname: text("pathname").notNull(),
  contentType: text("content_type"),
  size: integer("size"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ---- Suscriptores del newsletter ----
export const subscribers = pgTable("subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// ---- Blog (solo español, cuerpo en Markdown) ----
export const articles = pgTable("articles", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  status: text("status").$type<ArticleStatus>().default("draft").notNull(),
  title: text("title").notNull(),
  excerpt: text("excerpt"),
  body: text("body"),
  category: text("category"),
  coverUrl: text("cover_url"),
  coverPathname: text("cover_pathname"),
  author: text("author"),
  readMin: integer("read_min"),
  featured: boolean("featured").default(false).notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ---- Contenido editable del sitio (textos e imágenes autoadministrables) ----
// Key-value plano namespaced, p.ej. "home.hero.title". Ausencia de fila = se usa
// el fallback hardcodeado del componente (migración incremental sin regresiones).
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  type: text("type").$type<"text" | "image">().default("text").notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});

// ---- Tipos inferidos ----
export type SiteContentRow = typeof siteContent.$inferSelect;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type PropertyRow = typeof properties.$inferSelect;
export type NewPropertyRow = typeof properties.$inferInsert;
export type EstadoRow = typeof estados.$inferSelect;
export type PropertyPhotoRow = typeof propertyPhotos.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type NewLead = typeof leads.$inferInsert;
export type LeadComment = typeof leadComments.$inferSelect;
export type LeadEvent = typeof leadEvents.$inferSelect;
export type LeadActivity = typeof leadActivities.$inferSelect;
export type NewLeadActivity = typeof leadActivities.$inferInsert;
export type LeadFile = typeof leadFiles.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
export type ArticleRow = typeof articles.$inferSelect;
export type NewArticleRow = typeof articles.$inferInsert;

export type FeedbackStatus = "open" | "resolved";

// Enlaces de feedback: un token por cliente/ronda. El widget del sitio público solo
// aparece si la URL trae un token activo. Se crean y revocan desde el panel admin.
export const feedbackLinks = pgTable("feedback_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  token: text("token").notNull().unique(),
  label: text("label").notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// Notas que deja el cliente al hacer click en el sitio. Anónimas, con contexto del
// elemento clicado y posición en el documento para poder ubicar el pin.
export const feedbackNotes = pgTable("feedback_notes", {
  id: uuid("id").primaryKey().defaultRandom(),
  linkId: uuid("link_id")
    .notNull()
    .references(() => feedbackLinks.id, { onDelete: "cascade" }),
  path: text("path").notNull(),
  note: text("note").notNull(),
  selector: text("selector"),
  elementText: text("element_text"),
  xPct: integer("x_pct"),
  yPct: integer("y_pct"),
  viewportW: integer("viewport_w"),
  pageTitle: text("page_title"),
  status: text("status").$type<FeedbackStatus>().default("open").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});
