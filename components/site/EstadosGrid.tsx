import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Estado } from "@/lib/properties";

// Vitrina de estados. El número lo escribe el equipo desde el admin (contador
// manual), así pueden anunciar inventario que aún no está publicado.
export default function EstadosGrid({ estados, limit }: { estados: Estado[]; limit?: number }) {
  const items = limit ? estados.slice(0, limit) : estados;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {items.map((e) => (
        <Link
          key={e.slug}
          href={`/estados/${e.slug}`}
          className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-navy p-4 text-white sm:aspect-[4/3] sm:p-5"
        >
          {e.image ? (
            <Image
              src={e.image}
              alt=""
              fill
              sizes="(max-width: 640px) 50vw, 25vw"
              className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden
              className="absolute inset-0 bg-[#0a2f7a]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 85% 12%, rgba(220,116,55,.55), transparent 42%), radial-gradient(circle, rgba(255,255,255,.16) 1px, transparent 1.6px)",
                backgroundSize: "auto, 14px 14px",
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/90 via-ink-900/30 to-transparent" />
          <ArrowUpRight className="absolute right-4 top-4 h-5 w-5 opacity-0 transition-opacity group-hover:opacity-100" />
          <div className="relative">
            <p className="text-[1.05rem] font-semibold leading-tight sm:text-[1.15rem]">{e.name}</p>
            <p className="mt-1 text-[0.8rem] text-white/80">
              {e.contador > 0 ? (
                <>
                  <span className="text-[1.1rem] font-bold text-white">{e.contador}</span>{" "}
                  {e.contador === 1 ? "propiedad" : "propiedades"}
                </>
              ) : (
                "Próximamente"
              )}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
