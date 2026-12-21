import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { CRM_COOKIE, verifySession } from "@/lib/crm-auth";
import { BLOG_ENABLED } from "@/lib/features";

// Modo mantenimiento: tapa el sitio público con /mantenimiento.
// Se prende/apaga con la env MAINTENANCE_MODE=on en Vercel (requiere redeploy).
// El admin autenticado siempre ve el sitio real (bypass por sesión).
const MAINTENANCE = process.env.MAINTENANCE_MODE === "on";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Área admin: siempre protegida por sesión.
  if (pathname.startsWith("/admin")) {
    if (pathname.startsWith("/admin/login")) return NextResponse.next();
    const session = await verifySession(req.cookies.get(CRM_COOKIE)?.value);
    if (session) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Sitio público en mantenimiento: reescribe todo a /mantenimiento,
  // salvo que haya sesión admin válida (para poder revisar el avance).
  // Blog oculto: sus direcciones llevan al inicio.
  if (!BLOG_ENABLED && (pathname === "/blog" || pathname.startsWith("/blog/"))) {
    const url = req.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  if (MAINTENANCE && pathname !== "/mantenimiento") {
    const session = await verifySession(req.cookies.get(CRM_COOKIE)?.value);
    if (!session) {
      const url = req.nextUrl.clone();
      url.pathname = "/mantenimiento";
      url.search = "";
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Todo menos assets estáticos de Next, imágenes/fuentes y el favicon.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?)).*)",
  ],
};
