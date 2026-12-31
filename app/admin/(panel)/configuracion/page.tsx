import { redirect } from "next/navigation";

/** Las reglas de leads viven en Leads, Configuración; aquí queda lo general del CRM. */
export default function Configuracion() {
  redirect("/admin/configuracion/correos");
}
