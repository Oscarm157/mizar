import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/crm-session";
import { canViewDashboard, isReadOnly } from "@/lib/crm-permissions";
import { getDashboardMetrics } from "@/lib/crm-metrics";
import { getActiveUsers, getUpcomingActivities } from "@/lib/crm-data";
import { getProperties } from "@/lib/properties";
import { CATEGORIAS } from "@/components/propiedades/data";
import { PageHeader } from "@/components/crm/PageShell";
import { DashboardFilters } from "@/components/crm/dashboard/DashboardFilters";
import { KpiCards } from "@/components/crm/dashboard/KpiCards";
import { CommercialKpis } from "@/components/crm/dashboard/CommercialKpis";
import { Funnel } from "@/components/crm/dashboard/Funnel";
import { TrendChart } from "@/components/crm/dashboard/TrendChart";
import { SourceBreakdown } from "@/components/crm/dashboard/SourceBreakdown";
import { InteresBreakdown } from "@/components/crm/dashboard/InteresBreakdown";
import { AgentTable } from "@/components/crm/dashboard/AgentTable";
import { UpcomingActivities } from "@/components/crm/dashboard/UpcomingActivities";
import { CatalogBand } from "@/components/crm/dashboard/CatalogBand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panel · Admin Mizar",
  robots: { index: false, follow: false },
};

type Range = "month" | "30d" | "90d" | "year" | "all";
const RANGES: Range[] = ["month", "30d", "90d", "year", "all"];

const RANGE_COPY: Record<Range, string> = {
  month: "este mes",
  "30d": "los últimos 30 días",
  "90d": "los últimos 90 días",
  year: "lo que va del año",
  all: "todo el historial",
};

// Ventana [from, to] a partir del rango seleccionado.
function renderTime(): number {
  return Date.now();
}

function rangeWindow(range: Range): { from?: Date; to?: Date } {
  const now = new Date();
  if (range === "all") return {};
  if (range === "month") {
    return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  }
  if (range === "year") {
    return { from: new Date(now.getFullYear(), 0, 1), to: now };
  }
  const days = range === "90d" ? 90 : 30;
  const from = new Date(now);
  from.setDate(from.getDate() - days);
  return { from, to: now };
}


export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; owner?: string; source?: string }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (!canViewDashboard(me.role)) redirect("/admin");

  const sp = await searchParams;
  const range: Range = RANGES.includes(sp.range as Range) ? (sp.range as Range) : "30d";
  const { from, to } = rangeWindow(range);
  // Momento del render (server component, una vez por request) para marcar vencidas.
  const generatedAt = renderTime();

  const [metrics, agents, properties, upcomingActivities] = await Promise.all([
    getDashboardMetrics({ id: me.id, role: me.role }, { from, to, owner: sp.owner, source: sp.source }),
    getActiveUsers(),
    getProperties(),
    getUpcomingActivities({ id: me.id, role: me.role }),
  ]);

  const readOnly = isReadOnly(me.role);

  const catalogGroups = CATEGORIAS.map((c) => ({
    label: c.label,
    count: properties.filter((p) => p.categoria === c.value).length,
  }));

  return (
    <main className="container-v space-y-5 py-10 sm:py-14">
      <PageHeader
        eyebrow="Comercial"
        title="Resumen"
        description={`Actividad de leads en ${RANGE_COPY[range]}.`}
        actions={<DashboardFilters agents={agents} showAgent />}
      >
        {readOnly && (
          <span className="mt-2.5 inline-flex rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11.5px] font-medium text-ink">
            Solo lectura
          </span>
        )}
      </PageHeader>

      <KpiCards totals={metrics.totals} />

      <CommercialKpis totals={metrics.totals} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TrendChart trend={metrics.trend} />
        </div>
        <Funnel funnel={metrics.funnel} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SourceBreakdown bySource={metrics.bySource} />
        <InteresBreakdown byInteres={metrics.byInteres} />
      </div>

      <AgentTable byAgent={metrics.byAgent} />

      <UpcomingActivities items={upcomingActivities} now={generatedAt} />

      <CatalogBand total={properties.length} groups={catalogGroups} />
    </main>
  );
}
