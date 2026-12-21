"use client";

import { useTransition } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { deleteConversation } from "@/app/admin/(panel)/conversaciones/actions";

export function DeleteConversationButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (confirm("¿Eliminar esta conversación? Esta acción no se puede deshacer.")) start(() => deleteConversation(id));
      }}
      className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#be123c]/40 bg-white px-3 text-sm font-medium text-[#be123c] transition-colors hover:border-[#be123c] disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} /> : <Trash2 className="size-3.5" strokeWidth={1.9} />}
      Eliminar conversación
    </button>
  );
}
