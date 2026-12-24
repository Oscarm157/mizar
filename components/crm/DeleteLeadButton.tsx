"use client";

import { useTransition } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { deleteLead } from "@/app/admin/(panel)/leads/actions";

export function DeleteLeadButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm("¿Eliminar este lead? Esta acción no se puede deshacer."))
          start(() => deleteLead(id));
      }}
      title="Eliminar lead"
      className="inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-line bg-white px-3 py-2 text-[13px] font-medium text-ink transition-colors hover:border-[#be123c]/40 hover:text-[#be123c] disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" strokeWidth={2} />
      ) : (
        <Trash2 className="size-3.5" strokeWidth={1.9} />
      )}
    </button>
  );
}
