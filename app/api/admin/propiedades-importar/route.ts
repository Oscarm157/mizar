import { getCurrentUser } from "@/lib/crm-session";
import { leerArchivo, plantillaPropiedades } from "@/lib/excel-propiedades";
import { interpretarTabla } from "@/lib/importar-propiedades";
import { getTiposPropios } from "@/lib/tipos-propios";
import { getAdvisorOptions, getAllProperties } from "@/lib/properties";

export const runtime = "nodejs";

const MAX_BYTES = 4 * 1024 * 1024;

async function esAdmin() {
  const u = await getCurrentUser();
  return u?.role === "admin";
}

/** Descarga la plantilla de Excel con las listas al día (incluye al equipo actual). */
export async function GET() {
  if (!(await esAdmin())) return Response.json({ error: "Sin permiso." }, { status: 401 });
  const buf = await plantillaPropiedades(...(await Promise.all([getAdvisorOptions(), getTiposPropios()])));
  return new Response(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="plantilla-propiedades-mizar.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}

/** Lee el archivo y devuelve las propiedades con sus errores. No guarda nada. */
export async function POST(request: Request) {
  if (!(await esAdmin())) return Response.json({ error: "Tu sesión terminó. Entra de nuevo." }, { status: 401 });
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.size) return Response.json({ error: "El archivo está vacío." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "El archivo pesa más de 4 MB. Quita las imágenes pegadas en el Excel; las fotos se suben aparte." }, { status: 413 });
  if (!/\.(xlsx|csv|txt)$/i.test(file.name)) {
    return Response.json({ error: "Ese formato no se puede leer. En Excel elige Guardar como y selecciona Libro de Excel (.xlsx) o CSV." }, { status: 400 });
  }
  const tabla = await leerArchivo(file.name, await file.arrayBuffer());
  if (!tabla) return Response.json({ error: "No se pudo abrir el archivo. Ábrelo en Excel, guárdalo otra vez como .xlsx y súbelo de nuevo." }, { status: 400 });
  const [asesores, props, tipos] = await Promise.all([getAdvisorOptions(), getAllProperties(), getTiposPropios()]);
  const r = interpretarTabla(tabla, asesores, props, tipos);
  return Response.json(r, { status: "error" in r ? 400 : 200 });
}
