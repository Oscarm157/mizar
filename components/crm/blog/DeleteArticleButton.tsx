"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Trash2 } from "lucide-react";
import { Modal } from "@/components/crm/Modal";

function ConfirmButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-1.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60"
    >
      {pending ? "Borrando…" : "Borrar artículo"}
    </button>
  );
}

export function DeleteArticleButton({
  action,
}: {
  action: (formData: FormData) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-ghost text-red-600 hover:bg-red-50 hover:text-red-700"
      >
        <Trash2 className="size-[14px]" strokeWidth={2} />
        Borrar
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Borrar artículo" maxWidth={420}>
        <p className="text-[13.5px] leading-relaxed text-ink">
          Se elimina el artículo y no se puede deshacer.
        </p>
        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="btn-secondary btn-sm"
          >
            Cancelar
          </button>
          <form action={action}>
            <ConfirmButton />
          </form>
        </div>
      </Modal>
    </>
  );
}
