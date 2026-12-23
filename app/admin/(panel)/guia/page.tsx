import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/crm-session";
import { guiaPara } from "@/lib/guia";
import { Guia } from "@/components/crm/Guia";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guía de uso · Mizar Credit", robots: { index: false, follow: false } };

export default async function GuiaPage({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const me = await getCurrentUser();
  if (!me) redirect("/admin/login");
  const { tema } = await searchParams;
  const { temas, imagenes } = guiaPara(me.role === "agent" || me.role === "viewer" ? me.role : "admin");
  const inicial = temas.some((t) => t.id === tema) ? tema! : temas[0].id;

  return (
    <main className="container-v py-6 sm:py-8 print:p-0">
      {/* key: al venir de otra pantalla con otro tema, la guía arranca en él */}
      <Guia key={inicial} temas={temas} imagenes={imagenes} inicial={inicial} />
    </main>
  );
}
