import { BLOG_ENABLED } from "@/lib/features";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import Logo from "@/components/Logo";
import { EditableText } from "@/components/editable/Editable";
import { getContact } from "@/lib/site-contact";
import { getActiveEstados } from "@/lib/properties";
import { CATEGORIAS } from "@/components/propiedades/data";
import { content } from "@/lib/content";

function Social({ href, label, d }: { href: string; label: string; d: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-accent"
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
        <path d={d} />
      </svg>
    </a>
  );
}

const ICONS = {
  facebook:
    "M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z",
  instagram:
    "M12 7.4A4.6 4.6 0 1 0 12 16.6 4.6 4.6 0 0 0 12 7.4zm0 7.6a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm4.8-8.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zM21 7.3c-.1-1.4-.4-2.7-1.4-3.7S17.3 2.2 15.9 2.1C14.4 2 9.6 2 8.1 2.1 6.7 2.2 5.4 2.5 4.4 3.5S3 5.9 2.9 7.3C2.8 8.8 2.8 13.6 2.9 15.1c.1 1.4.4 2.7 1.4 3.7s2.3 1.3 3.7 1.4c1.5.1 6.3.1 7.8 0 1.4-.1 2.7-.4 3.7-1.4s1.3-2.3 1.4-3.7c.1-1.5.1-6.3.1-7.8z",
  tiktok:
    "M19.6 8.3a6.3 6.3 0 0 1-3.7-1.2v6.4a5.6 5.6 0 1 1-4.8-5.5v3.1a2.6 2.6 0 1 0 1.8 2.4V2h3a3.7 3.7 0 0 0 3.7 3.4z",
  linkedin:
    "M6.9 21H3.3V9h3.6v12zM5.1 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM21 21h-3.6v-5.8c0-1.4 0-3.2-2-3.2s-2.2 1.5-2.2 3.1V21H9.6V9H13v1.6c.5-.9 1.7-1.9 3.4-1.9 3.7 0 4.4 2.4 4.4 5.5V21z",
};

export default async function Footer() {
  const [contact, estados, tagline] = await Promise.all([
    getContact(),
    getActiveEstados(),
    content(
      "footer.tagline",
      "Terrenos, lotes con financiamiento y propiedades con descuento en todo México. Sin pagos por adelantado para ver opciones."
    ),
  ]);

  return (
    <footer className="bg-ink-900 text-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr] lg:py-16">
        <div>
          <Logo dark />
          <p className="mt-5 max-w-sm text-[0.92rem] leading-relaxed text-white/70">
            <EditableText id="footer.tagline" value={tagline} multiline />
          </p>
          <div className="mt-6 flex gap-2.5">
            <Social href={contact.social.facebook} label="Facebook" d={ICONS.facebook} />
            <Social href={contact.social.instagram} label="Instagram" d={ICONS.instagram} />
            <Social href={contact.social.tiktok} label="TikTok" d={ICONS.tiktok} />
            <Social href={contact.social.linkedin} label="LinkedIn" d={ICONS.linkedin} />
          </div>
        </div>

        <details className="group border-y border-white/15 sm:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between py-3.5 text-[0.98rem] font-semibold text-white [&::-webkit-details-marker]:hidden">
            Propiedades <span className="text-[1.2rem] leading-none text-white/70 group-open:rotate-45">+</span>
          </summary>
          <ul className="space-y-1 pb-3 text-[0.95rem] text-white/80">
            <li><Link className="block py-2" href="/propiedades">Todo el inventario</Link></li>
            <li><Link className="block py-2" href="/top">Propiedades TOP</Link></li>
            <li><Link className="block py-2" href="/entregas-inmediatas">Entregas inmediatas</Link></li>
            <li><Link className="block py-2" href="/terrenos">Terrenos</Link></li>
            <li><Link className="block py-2" href="/cesiones">Cesiones de derechos</Link></li>
            <li><Link className="block py-2" href="/propiedades/los-venados">Lotes Los Venados</Link></li>
            <li><Link className="block py-2" href="/estados">Propiedades por estado</Link></li>
            <li><Link className="block py-2" href="/calculadora">Calculadora</Link></li>
          </ul>
        </details>

        <div className="hidden sm:block">
          <p className="text-[0.95rem] font-semibold text-white">Propiedades</p>
          <ul className="mt-4 space-y-2.5 text-[0.92rem] text-white/75">
            <li><Link className="hover:text-white" href="/propiedades">Buscar propiedades</Link></li>
            <li><Link className="hover:text-white" href="/top">Propiedades TOP</Link></li>
            {CATEGORIAS.map((c) => (
              <li key={c.value}>
                <Link className="hover:text-white" href={c.href}>{c.label}</Link>
              </li>
            ))}
            <li><Link className="hover:text-white" href="/calculadora">Calculadora</Link></li>
          </ul>
        </div>

        <div className="hidden sm:block">
          <p className="text-[0.95rem] font-semibold text-white">Por estado</p>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[0.88rem] text-white/75 lg:grid-cols-1">
            {estados.filter((e) => e.contador > 0).sort((a, b) => b.contador - a.contador).slice(0, 10).sort((a, b) => a.name.localeCompare(b.name, "es")).map((e) => (
              <li key={e.slug}>
                <Link className="hover:text-white" href={`/estados/${e.slug}`}>{e.name}</Link>
              </li>
            ))}
            <li><Link className="font-semibold text-white hover:text-accent" href="/estados">Ver todos los estados</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-[0.95rem] font-semibold text-white">Contacto</p>
          <ul className="mt-4 space-y-3.5 text-[0.92rem] text-white/80">
            <li>
              <a href={contact.tel} className="flex items-start gap-3 hover:text-white">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <EditableText id="contact.phoneDisplay" value={contact.phoneDisplay} />
              </a>
            </li>
            <li>
              <a href={`mailto:${contact.email}`} className="flex items-start gap-3 hover:text-white">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <EditableText id="contact.email" value={contact.email} />
              </a>
            </li>
            {contact.offices.map((o) => (
              <li key={o.city}>
                <a href={o.maps} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 hover:text-white">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>
                    <span className="font-semibold text-white">{o.city}</span>
                    <br />
                    <span className="text-white/65">{o.address}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-[0.8rem] text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Mizar Credit. Todos los derechos reservados.</p>
          <div className="flex gap-5">
            <Link href="/aviso-de-privacidad" className="hover:text-white">Aviso de privacidad</Link>
            {BLOG_ENABLED && <Link href="/blog" className="hover:text-white">Blog</Link>}
            <Link href="/admin" className="hover:text-white">Acceso equipo</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
