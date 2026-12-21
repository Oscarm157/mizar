import { redirect } from "next/navigation";

// Estados ahora vive como pestaña dentro de Propiedades.
export default function AdminEstadosRedirect() {
  redirect("/admin/propiedades/estados");
}
