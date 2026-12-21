"use client";

import { useEffect, useState, useTransition } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Plus, Copy, Check, ShieldCheck, UserCog, Eye, X } from "lucide-react";
import { createUser } from "@/app/admin/(panel)/usuarios/actions";
import type { UserRole } from "@/lib/schema";

const labelCls = "mb-1.5 block text-[0.82rem] font-semibold text-navy";
const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[0.92rem] text-navy placeholder:text-ink/50 outline-none transition-colors focus:border-brand focus:bg-white focus:ring-2 focus:ring-brand/15";

const ROLE_OPTIONS: { value: UserRole; label: string; hint: string; icon: typeof ShieldCheck }[] = [
  { value: "agent", label: "Asesor", hint: "Solo trabaja los leads que tiene asignados", icon: UserCog },
  { value: "admin", label: "Administrador", hint: "Todo, incluida la gestión de usuarios", icon: ShieldCheck },
  { value: "viewer", label: "Lector", hint: "Ve todos los leads, sin poder editar", icon: Eye },
];

/** Overlay autocontenido para no chocar con el módulo de leads. */
export function Overlay({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-5">
          <motion.button
            type="button"
            aria-label="Cerrar"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-navy/45 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative w-full max-w-[420px] rounded-t-2xl border border-line bg-white p-6 shadow-card-float sm:rounded-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[1.15rem] font-semibold tracking-tight text-navy">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="grid h-8 w-8 place-items-center rounded-lg text-ink transition-colors hover:bg-surface hover:text-navy"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function RolePicker({ role, setRole }: { role: UserRole; setRole: (r: UserRole) => void }) {
  return (
    <fieldset>
      <span className={labelCls}>Rol</span>
      <input type="hidden" name="role" value={role} />
      <div className="space-y-1.5">
        {ROLE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const sel = role === opt.value;
          return (
            <button
              type="button"
              key={opt.value}
              onClick={() => setRole(opt.value)}
              className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                sel ? "border-brand bg-brand-light" : "border-line bg-white hover:border-brand/40"
              }`}
            >
              <Icon
                className={`size-4 shrink-0 ${sel ? "text-brand" : "text-ink"}`}
                strokeWidth={1.9}
              />
              <span className="min-w-0 flex-1">
                <span className={`block text-[0.86rem] font-semibold ${sel ? "text-brand" : "text-navy"}`}>
                  {opt.label}
                </span>
                <span className="block text-[0.78rem] text-ink">{opt.hint}</span>
              </span>
              {sel && (
                <motion.span
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="grid size-4 shrink-0 place-items-center rounded-full bg-brand text-white"
                >
                  <Check className="size-3" strokeWidth={3} />
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function AddUserModal() {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<UserRole>("agent");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ name: string; password: string; link?: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const close = () => {
    setOpen(false);
    setError(null);
    setCreated(null);
    setCopied(false);
    setRole("agent");
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary h-11">
        <Plus className="h-[18px] w-[18px]" strokeWidth={2.1} />
        Agregar usuario
      </button>

      <Overlay open={open} onClose={close} title={created ? "Usuario creado" : "Nuevo usuario"}>
        {created ? (
          <div className="space-y-4">
            <p className="text-[0.9rem] text-ink">
              Envía este enlace a <strong className="text-navy">{created.name}</strong>. Al abrirlo define su propia contraseña y entra. Es de un solo uso y vence en 7 días.
            </p>
            {created.link && (
              <div className="rounded-lg border-2 border-line bg-surface px-3.5 py-2.5">
                <code className="block break-all text-[0.8rem] text-navy">{created.link}</code>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(created.link ?? "");
                    setCopied(true);
                  }}
                  className="mt-2 inline-flex items-center gap-1 text-[0.85rem] font-semibold text-brand transition-colors hover:text-brand-dark"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? "Enlace copiado" : "Copiar enlace"}
                </button>
              </div>
            )}
            <p className="text-[0.8rem] text-ink">
              Alternativa: contraseña temporal <code className="font-semibold text-navy">{created.password}</code> (la cambia al entrar).
            </p>
            <button onClick={close} className="btn-secondary h-11 w-full">
              Listo
            </button>
          </div>
        ) : (
          <form
            action={(fd) =>
              startTransition(async () => {
                setError(null);
                const res = await createUser(fd);
                if (res.error) setError(res.error);
                else if (res.tempPassword)
                  setCreated({ name: String(fd.get("name")), password: res.tempPassword, link: res.inviteLink });
              })
            }
            className="space-y-3.5"
          >
            <div>
              <label className={labelCls} htmlFor="u-name">Nombre</label>
              <input id="u-name" name="name" required autoFocus className={inputCls} placeholder="Nombre completo" />
            </div>
            <div>
              <label className={labelCls} htmlFor="u-email">Correo</label>
              <input id="u-email" name="email" type="email" required className={inputCls} placeholder="nombre@mizar.mx" />
            </div>
            <div>
              <label className={labelCls} htmlFor="u-phone">WhatsApp (opcional)</label>
              <input id="u-phone" name="phone" type="tel" inputMode="tel" className={inputCls} placeholder="664 123 4567" />
              <p className="mt-1 text-[0.78rem] text-ink">Se muestra en las propiedades donde sea el asesor.</p>
            </div>
            <div>
              <label className={labelCls} htmlFor="u-password">Contraseña temporal</label>
              <input id="u-password" name="password" minLength={8} className={inputCls} placeholder="En blanco para generarla" />
              <p className="mt-1 text-[0.78rem] text-ink">En blanco genera una aleatoria. Al menos 8 caracteres.</p>
            </div>

            <RolePicker role={role} setRole={setRole} />

            {error && <p className="text-[0.82rem] text-red-700">{error}</p>}
            <button type="submit" disabled={pending} className="btn-primary h-11 w-full disabled:opacity-60">
              {pending ? "Creando..." : "Crear usuario"}
            </button>
          </form>
        )}
      </Overlay>
    </>
  );
}
