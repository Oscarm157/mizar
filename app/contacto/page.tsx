import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import ContactoForm from "@/components/site/ContactoForm";
import { ChatButton } from "@/components/site/HeroActions";
import { CONTACT } from "@/lib/contact";
import { getContact } from "@/lib/site-contact";
import MapFrame from "@/components/propiedad-detalle/MapFrame";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contacta a un asesor de Mizar Credit en Tijuana. WhatsApp, teléfono, correo o chat.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactoPage() {
  const c = await getContact();
  const canales = [
    { icon: MessageCircle, label: "WhatsApp", value: "Respuesta en minutos, en horario de oficina", href: c.wa() },
    { icon: Phone, label: "Teléfono", value: c.phoneDisplay, href: c.tel },
    { icon: Mail, label: "Correo", value: c.email, href: `mailto:${c.email}` },
  ];
  return (
    <>
      <Navbar dark />
      <main>
        <PageHero
          eyebrow="Contacto"
          title="Hablemos de tu próxima inversión"
          sub="Un asesor te responde con disponibilidad, plano y plan de pagos. Sin compromiso."
          crumbs={[{ href: "/contacto", label: "Contacto" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {canales.map((k) => (
                  <li key={k.label}>
                    <a
                      href={k.href}
                      target={k.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-surface"
                    >
                      <k.icon className="h-5 w-5 shrink-0 text-accent" />
                      <span className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-3">
                        <span className="shrink-0 sm:w-20 text-[0.88rem] text-ink">{k.label}</span>
                        <span className="min-w-0 font-semibold leading-snug text-navy">{k.value}</span>
                      </span>
                    </a>
                  </li>
                ))}
                <li>
                  <ChatButton className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-surface">
                    <MessageCircle className="h-5 w-5 shrink-0 text-accent" />
                    <span className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-3">
                      <span className="shrink-0 sm:w-20 text-[0.88rem] text-ink">Chat 24/7</span>
                      <span className="min-w-0 font-semibold leading-snug text-navy">Mariana, asistente virtual</span>
                    </span>
                  </ChatButton>
                </li>
              </ul>

              <h2 className="mt-8 text-[1.15rem] font-semibold text-navy">Oficina</h2>
              <ul className="mt-4 grid gap-4">
                {CONTACT.offices.map((o) => (
                  <li key={o.city} className="overflow-hidden rounded-2xl border-2 border-line bg-white">
                    <div className="h-64 border-b-2 border-line bg-surface sm:h-72">
                      <MapFrame src={`https://maps.google.com/maps?q=${encodeURIComponent(o.address)}&z=16&output=embed`} title={`Mapa de la oficina en ${o.city}`} locked={false} />
                    </div>
                    <div className="p-5">
                    <p className="font-semibold text-navy">{o.city}</p>
                    <p className="mt-1.5 flex gap-2 text-[0.9rem] leading-relaxed text-ink">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-violet" /> {o.address}
                    </p>
                    <a
                      href={o.maps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block text-[0.88rem] font-semibold text-accent hover:underline"
                    >
                      Cómo llegar
                    </a>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-center gap-2 text-[0.9rem] text-ink">
                <Clock className="h-4 w-4 text-violet" /> {CONTACT.hours}
              </p>
            </div>

            <div className="order-first rounded-[1.75rem] border border-line bg-white p-5 shadow-card-sm sm:p-8 lg:order-none">
              <h2 className="text-[1.3rem] font-bold text-navy">Déjanos tus datos</h2>
              <p className="mb-5 mt-1 text-[0.95rem] text-ink">Te contactamos en menos de un día hábil.</p>
              <ContactoForm />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
