import Link from "next/link";
import { ExternalLink, User } from "lucide-react";
import Logo from "@/components/Logo";

export default function AdminHeader() {
  return (
    <header className="relative overflow-hidden border-b border-white/10 bg-ink-900">
      {/* Aurora glow azul sutil */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 130% at 10% 0%, rgba(36,86,230,0.28), transparent 60%), radial-gradient(40% 120% at 100% 100%, rgba(36,86,230,0.14), transparent 60%)",
        }}
      />
      <div className="container-v relative flex h-[68px] items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="Mizar">
            <Logo dark />
          </Link>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <span className="hidden text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-white/55 sm:block">
            Panel de administración
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[0.8rem] font-semibold text-white/80 transition-colors hover:border-white/40 hover:text-white sm:inline-flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Ver sitio
          </Link>
          <span className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/5 py-1 pl-1 pr-3.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-white">
              <User className="h-4 w-4" />
            </span>
            <span className="hidden text-[0.82rem] font-medium text-white/85 sm:block">
              Administrador
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
