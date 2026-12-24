import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Logo from "@/components/Logo";

/** Pantalla centrada para invitación y recuperación de contraseña. */
export default function AccesoCard({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-surface px-5 py-10">
      <main className="w-full max-w-[400px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <Logo />
          <span className="mt-6 grid h-11 w-11 place-items-center rounded-xl bg-navy text-white">
            <Icon className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <h1 className="mt-4 text-balance font-display text-[1.55rem] font-semibold tracking-tight text-navy">{title}</h1>
          <p className="mt-1.5 text-[0.95rem] leading-relaxed text-ink [overflow-wrap:anywhere]">{text}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
