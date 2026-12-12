import Image from "next/image";
import Link from "next/link";
import type { Estado } from "@/lib/properties";

// Tiras verticales con foto del estado, nombre de lado y número grande: el
// recurso más reconocible del sitio anterior. Scroll horizontal en todas las
// pantallas; el número es el contador manual que el equipo edita en el admin.
export default function EstadosStrips({ estados }: { estados: Estado[] }) {
  return (
    <div className="no-scrollbar bleed-x flex snap-x snap-mandatory overflow-x-auto">
      <ul className="flex gap-2">
        {estados.map((e) => (
          <li key={e.slug} className="snap-start">
            <Link
              href={`/estados/${e.slug}`}
              className="group relative block h-[22rem] w-[8.5rem] overflow-hidden rounded-xl bg-navy text-white sm:h-[26rem] sm:w-[10rem]"
            >
              {e.image && (
                <Image
                  src={e.image}
                  alt=""
                  fill
                  sizes="160px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-b from-navy/55 via-transparent to-navy/80" />
              <span
                className={`absolute left-3 top-4 font-display font-bold uppercase leading-none tracking-wide [writing-mode:vertical-rl] ${
                  e.name.length > 12 ? "text-[1rem] sm:text-[1.1rem]" : "text-[1.25rem] sm:text-[1.4rem]"
                }`}
              >
                {e.name}
              </span>
              <span className="absolute inset-x-3 bottom-4">
                {e.contador > 0 ? (
                  <>
                    <span className="block font-display text-[2.4rem] font-bold leading-none">{e.contador}</span>
                    <span className="mt-1 block border-t border-white/40 pt-1.5 text-[0.7rem] font-semibold uppercase tracking-wide">
                      {e.contador === 1 ? "Propiedad" : "Propiedades"}
                    </span>
                  </>
                ) : (
                  <span className="block border-t border-white/40 pt-1.5 text-[0.65rem] font-semibold uppercase">
                    Próximamente
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
