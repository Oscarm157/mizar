import { getCurrentUser } from "@/lib/crm-session";

export const runtime = "nodejs";

// Solo confirma si el visitante es admin. No expone ningún dato sensible.
export async function GET() {
  const u = await getCurrentUser();
  return Response.json({ admin: u?.role === "admin" });
}
