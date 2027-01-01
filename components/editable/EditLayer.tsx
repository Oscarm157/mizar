"use client";

import { useHydrated } from "@/lib/use-client-store";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Pencil, Check } from "lucide-react";

type EditCtx = { editMode: boolean; enter: () => void; exit: () => void };

const Ctx = createContext<EditCtx>({ editMode: false, enter: () => {}, exit: () => {} });

export function useEdit() {
  return useContext(Ctx);
}

function hasCookie(name: string) {
  return new RegExp(`(?:^|; )${name}=1`).test(document.cookie);
}

export default function EditLayer({ children }: { children: React.ReactNode }) {
  const [wantEdit, setEditMode] = useState(false);
  const [adminOk, setAdminOk] = useState(false);
  const pathname = usePathname();
  const inCrm = pathname?.startsWith("/admin") ?? false;
  const hydrated = useHydrated();

  // Las cookies se leen en cada render (el layout raíz persiste entre
  // navegaciones y el login las pone después). El público no tiene cookies.
  const flagged = hydrated && (hasCookie("vt_admin") || hasCookie("vt_edit"));
  const isAdmin = flagged && adminOk;
  const editMode = isAdmin && wantEdit;

  // Se re-evalúa en cada navegación: el layout raíz persiste, así que un effect
  // de solo-montaje no vería las cookies puestas tras el login. El público no
  // tiene cookies -> no hace fetch ni muestra nada.
  useEffect(() => {
    if (!flagged) return;
    const editCookie = hasCookie("vt_edit");
    let alive = true;
    fetch("/api/edit/session")
      .then((r) => r.json())
      .then((d: { admin?: boolean }) => {
        if (!alive) return;
        setAdminOk(Boolean(d.admin));
        setEditMode(Boolean(d.admin) && editCookie);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname, flagged]);

  function enter() {
    document.cookie = "vt_edit=1; path=/; max-age=28800; samesite=lax";
    setEditMode(true);
  }
  function exit() {
    document.cookie = "vt_edit=; path=/; max-age=0";
    setEditMode(false);
  }

  return (
    <Ctx.Provider value={{ editMode, enter, exit }}>
      {children}

      {/* El modo de edición solo se activa desde el CRM (botón "Editar sitio"): navegar el sitio
          con la sesión abierta se ve igual que para un visitante. */}
      {editMode && !inCrm && (
        <div className="fixed bottom-5 left-1/2 z-[200] flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-navy px-5 py-2.5 text-white shadow-xl">
          <span className="flex items-center gap-2 text-[0.88rem] font-semibold">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-brand">
              <Pencil className="h-3 w-3" />
            </span>
            Editando sitio
          </span>
          <span className="hidden text-[0.78rem] text-white/55 sm:inline">
            Haz clic en un texto o en Cambiar foto
          </span>
          <button
            onClick={exit}
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[0.82rem] font-semibold text-navy transition-colors hover:bg-brand hover:text-white"
          >
            <Check className="h-3.5 w-3.5" />
            Finalizar
          </button>
        </div>
      )}
    </Ctx.Provider>
  );
}
