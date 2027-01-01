"use client";

import { useState, useTransition } from "react";
import { Pencil, KeyRound, UserX, UserCheck, Copy, Check, Loader2, Trash2, Link2 } from "lucide-react";
import { updateUser, setUserActive, resetUserPassword, deleteUser, createInviteLink } from "@/app/admin/(panel)/usuarios/actions";
import type { UserRole } from "@/lib/schema";
import { Overlay, RolePicker } from "@/components/crm/AddUserModal";

const labelCls = "mb-1.5 block text-[0.82rem] font-semibold text-navy";
const inputCls =
  "w-full rounded-lg border-2 border-line bg-surface px-3.5 py-2.5 text-base sm:text-[0.92rem] text-navy placeholder:text-ink/50 outline-none transition-colors focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

type EditUser = { id: string; name: string; email: string; role: UserRole; phone?: string | null };

export function EditUserModal({ user }: { user: EditUser }) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<UserRole>(user.role);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const openModal = () => {
    setRole(user.role);
    setError(null);
    setOpen(true);
  };

  return (
    <>
      <button
        onClick={openModal}
        title="Editar usuario"
        aria-label="Editar usuario"
        className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-brand-light hover:text-brand"
      >
        <Pencil className="size-4" strokeWidth={1.8} />
      </button>

      <Overlay open={open} onClose={() => setOpen(false)} title="Editar usuario">
        <form
          action={(fd) =>
            startTransition(async () => {
              setError(null);
              const res = await updateUser(user.id, {
                name: String(fd.get("name") ?? ""),
                email: String(fd.get("email") ?? ""),
                phone: String(fd.get("phone") ?? ""),
                role,
              });
              if (res.error) setError(res.error);
              else setOpen(false);
            })
          }
          className="space-y-3.5"
        >
          <div>
            <label className={labelCls} htmlFor="e-name">Nombre</label>
            <input id="e-name" name="name" required defaultValue={user.name} className={inputCls} placeholder="Ej.: Ana López" />
          </div>
          <div>
            <label className={labelCls} htmlFor="e-email">Correo</label>
            <input id="e-email" name="email" type="email" required defaultValue={user.email} className={inputCls} placeholder="Ej.: nombre@mizar.mx" />
          </div>
          <div>
            <label className={labelCls} htmlFor="e-phone">WhatsApp (opcional)</label>
            <input id="e-phone" name="phone" type="tel" inputMode="tel" defaultValue={user.phone ?? ""} className={inputCls} placeholder="Ej.: 664 123 4567" />
          </div>

          <RolePicker role={role} setRole={setRole} />

          {error && <p className="text-[0.82rem] text-red-700">{error}</p>}
          <div className="flex items-center gap-2 pt-1">
            <button type="submit" disabled={pending} className="btn-primary h-11 flex-1 disabled:opacity-60">
              {pending ? "Guardando..." : "Guardar cambios"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className="btn-secondary h-11">
              Cancelar
            </button>
          </div>
        </form>
      </Overlay>
    </>
  );
}

/** Acciones por fila: editar, restablecer contraseña, activar/desactivar. */
export function UserRowActions({
  user,
  active,
  isSelf,
}: {
  user: EditUser;
  active: boolean;
  isSelf: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [temp, setTemp] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [linked, setLinked] = useState(false);

  return (
    <div className="flex items-center justify-end gap-1.5">
      <EditUserModal user={user} />

      {temp ? (
        <span className="inline-flex items-center gap-2 rounded-lg border-2 border-line bg-surface px-2.5 py-1.5">
          <code className="text-[0.8rem] font-medium tabular-nums text-navy">{temp}</code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(temp);
              setCopied(true);
            }}
            title="Copiar"
            className="text-brand transition-colors hover:text-brand-dark"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          </button>
        </span>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await resetUserPassword(user.id);
              setTemp(res.tempPassword);
            })
          }
          title="Restablecer contraseña"
          aria-label="Restablecer contraseña"
          className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-brand-light hover:text-brand disabled:opacity-50"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" strokeWidth={1.8} />}
        </button>
      )}

      {!isSelf && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await createInviteLink(user.id);
              if (res.inviteLink) {
                await navigator.clipboard?.writeText(res.inviteLink);
                setLinked(true);
                window.setTimeout(() => setLinked(false), 2500);
              }
            })
          }
          title="Copiar enlace de invitación (vence en 7 días)"
          aria-label="Copiar enlace de invitación"
          className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-brand-light hover:text-brand disabled:opacity-50"
        >
          {linked ? <Check className="size-4 text-emerald-600" /> : <Link2 className="size-4" strokeWidth={1.8} />}
        </button>
      )}

      {!isSelf && (
        <button
          type="button"
          disabled={pending}
          onClick={() => startTransition(() => setUserActive(user.id, !active))}
          title={active ? "Desactivar" : "Reactivar"}
          aria-label={active ? "Desactivar" : "Reactivar"}
          className={`grid h-8 w-8 place-items-center rounded-lg transition-colors disabled:opacity-50 ${
            active ? "text-ink hover:bg-surface hover:text-navy" : "text-brand hover:bg-brand-light"
          }`}
        >
          {active ? <UserX className="size-4" strokeWidth={1.8} /> : <UserCheck className="size-4" strokeWidth={1.8} />}
        </button>
      )}

      {!isSelf && (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirm(`¿Eliminar a ${user.name}? Esta acción no se puede deshacer.`)) return;
            startTransition(async () => {
              const res = await deleteUser(user.id);
              if (res.error) alert(res.error);
            });
          }}
          title="Eliminar usuario"
          aria-label="Eliminar usuario"
          className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-red-50 hover:text-[#be123c] disabled:opacity-50"
        >
          <Trash2 className="size-4" strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}
