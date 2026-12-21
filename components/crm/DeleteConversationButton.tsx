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
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg text-[13px] font-medium text-[#be123c] underline-offset-2 hover:underline disabled:opacity-60"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" strokeWidth={2} /> : <Trash2 className="size-3.5" strokeWidth={1.9} />}
      Eliminar conversación
    </button>
  );
}
