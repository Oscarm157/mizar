import { redirect } from "next/navigation";
import EstadosManager from "@/components/admin/EstadosManager";
import { getCurrentUser } from "@/lib/crm-session";
import { getEstados, getCategoriaEstadoCounts } from "@/lib/properties";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Estados · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminEstados() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (me.role !== "admin") redirect("/admin");

  const [estados, counts] = await Promise.all([getEstados(), getCategoriaEstadoCounts()]);
  // Publicadas por estado (todas las pestañas), como referencia para el contador manual.
  const publicadas: Record<string, number> = {};
  for (const byEstado of Object.values(counts)) {
    for (const [slug, n] of Object.entries(byEstado)) publicadas[slug] = (publicadas[slug] ?? 0) + n;
  }
  return <EstadosManager initial={estados} publicadas={publicadas} />;
}
