import { redirect } from "next/navigation";
import ImportarPropiedades from "@/components/admin/ImportarPropiedades";
import { getTiposPropios } from "@/lib/tipos-propios";
import { getCurrentUser } from "@/lib/crm-session";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Subir desde Excel · Admin Mizar",
  robots: { index: false, follow: false },
};

export default async function AdminImportarPropiedades() {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  if (me.role !== "admin") redirect("/admin");
  return <ImportarPropiedades tipos={await getTiposPropios()} />;
}
