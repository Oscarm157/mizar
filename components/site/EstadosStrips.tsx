import Image from "next/image";
import Link from "next/link";
import type { Estado } from "@/lib/properties";

// Tiras verticales con foto del estado, nombre de lado y número grande: el
// recurso más reconocible del sitio anterior. Scroll horizontal en todas las
// pantallas; el número es el contador manual que el equipo edita en el admin.
export default function EstadosStrips({ estados }: { estados: Estado[] }) {
  return (
    <div className="no-scrollbar bleed-x flex snap-x snap-mandatory overflow-x-auto">
      <ul className="flex gap-3">
        {estados.map((e) => (
          <li key={e.slug} className="snap-start">
            <Link
              href={`/estados/${e.slug}`}
              className="group relative block h-[21rem] w-[10.5rem] overflow-hidden rounded-2xl bg-navy text-white sm:h-[24rem] sm:w-[13rem]"
            >
              {e.image && (
                <Image
                  src={e.image}
                  alt=""
                  fill
                  sizes="210px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <span className="absolute inset-0 bg-gradient-to-b from-navy/55 via-transparent to-navy/80" />
              <span
                className={`absolute left-4 top-5 font-display font-bold uppercase leading-none tracking-wide [writing-mode:vertical-rl] ${
                  e.name.length > 12 ? "text-[1.15rem] sm:text-[1.3rem]" : "text-[1.4rem] sm:text-[1.6rem]"
                }`}
              >
                {e.name}
              </span>
              <span className="absolute inset-x-4 bottom-5">
                {e.contador > 0 ? (
                  <>
                    <span className="block font-display text-[2.4rem] font-bold leading-none">{e.contador}</span>
                    <span className="mt-1 block border-t border-white/40 pt-2 text-[0.85rem] font-semibold">
                      {e.contador === 1 ? "Propiedad" : "Propiedades"}
                    </span>
                  </>
                ) : (
                  <span className="block border-t border-white/40 pt-2 text-[0.85rem] font-semibold">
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
