"use client";

import type { DashboardMetrics } from "@/lib/crm-metrics";
import { Breakdown } from "./Breakdown";

export function InteresBreakdown({ byInteres }: { byInteres: DashboardMetrics["byInteres"] }) {
  // Top 6 para que la lista no se vuelva interminable.
  const rows = byInteres.slice(0, 6).map((r) => ({ label: r.label, count: r.count }));

  return (
    <Breakdown
      title="Por interés"
      subtitle="Tipo de propiedad que busca cada lead"
      rows={rows}
      emptyCopy="Sin datos en este periodo."
    />
  );
}
