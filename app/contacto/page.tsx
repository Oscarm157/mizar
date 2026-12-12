import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Navbar from "@/components/site/Navbar";
import Footer from "@/components/site/Footer";
import PageHero from "@/components/site/PageHero";
import ContactoForm from "@/components/site/ContactoForm";
import { ChatButton } from "@/components/site/HeroActions";
import { CONTACT } from "@/lib/contact";
import { getContact } from "@/lib/site-contact";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contacto",
  description: "Habla con un asesor de Mizar Credit en Tijuana o Aguascalientes. WhatsApp, teléfono, correo o chat.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactoPage() {
  const c = await getContact();
  const canales = [
    { icon: MessageCircle, label: "WhatsApp", value: "Respuesta en minutos", href: c.wa() },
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
          sub="Un asesor te responde con disponibilidad, plano y corrida de pagos. Sin compromiso."
          crumbs={[{ href: "/contacto", label: "Contacto" }]}
        />
        <section className="py-10 sm:py-14">
          <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <ul className="grid gap-3">
                {canales.map((k) => (
                  <li key={k.label}>
                    <a
                      href={k.href}
                      target={k.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-violet/40"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-light text-navy">
                        <k.icon className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block text-[0.8rem] text-ink">{k.label}</span>
                        <span className="block font-semibold text-navy">{k.value}</span>
                      </span>
                    </a>
                  </li>
                ))}
                <li>
                  <ChatButton className="flex w-full items-center gap-4 rounded-2xl bg-navy p-4 text-left text-white">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent">
                      <MessageCircle className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="block text-[0.8rem] text-white/70">Asesor virtual 24/7</span>
                      <span className="block font-semibold">Resuelve tus dudas ahora</span>
                    </span>
                  </ChatButton>
                </li>
              </ul>

              <h2 className="mt-10 text-[1.15rem] font-semibold text-navy">Oficinas</h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {CONTACT.offices.map((o) => (
                  <li key={o.city} className="rounded-2xl bg-surface p-5">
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
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-center gap-2 text-[0.9rem] text-ink">
                <Clock className="h-4 w-4 text-violet" /> {CONTACT.hours}
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-line bg-white p-5 shadow-card-sm sm:p-8">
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
