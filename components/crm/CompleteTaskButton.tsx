"use client";

import { useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { completeLeadActivity } from "@/app/admin/(panel)/leads/actions";

export function CompleteTaskButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => completeLeadActivity(id))}
      className="inline-flex h-10 items-center gap-1.5 rounded-lg border-2 border-navy/25 bg-white px-3 text-[13px] font-semibold text-navy transition-colors hover:border-emerald-600 hover:text-emerald-700 disabled:opacity-60 sm:h-9"
    >
      {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" strokeWidth={2.5} />}
      Hecha
    </button>
  );
}
