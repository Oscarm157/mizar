"use client";

import type { DashboardMetrics } from "@/lib/crm-metrics";
import { Breakdown } from "./Breakdown";

export function SourceBreakdown({ bySource }: { bySource: DashboardMetrics["bySource"] }) {
  const rows = bySource.map((r) => ({
    label: r.source,
    count: r.count,
  }));

  return (
    <Breakdown
      title="Por canal"
      subtitle="TikTok, Meta, lonas con QR, Google y captura manual"
      rows={rows}
      emptyCopy="Sin datos en este periodo."
    />
  );
}
