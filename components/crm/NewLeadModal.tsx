"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Plus } from "lucide-react";
import { createLead } from "@/app/admin/(panel)/leads/actions";
import { Modal } from "./Modal";
import { CANALES_MANUALES } from "@/lib/lead-canal";

const labelCls = "mb-1 block text-[12.5px] font-medium text-navy";
const inputCls =
  "w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-[14px] text-navy outline-none transition-colors focus:border-brand";

function CreateButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-[0.95rem] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
    >
      {pending ? "Creando…" : "Crear lead"}
    </button>
  );
}

export function NewLeadModal() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [canal, setCanal] = useState("");
  const valid = name.trim() !== "" && (email.trim() !== "" || phone.trim() !== "");

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 py-2 text-[0.9rem] font-semibold text-white transition-colors hover:bg-brand-dark"
      >
        <Plus className="size-[15px]" strokeWidth={2.1} />
        Nuevo lead
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Nuevo lead" maxWidth={400}>
        <form action={createLead} className="space-y-3.5">
          <div>
            <label className={labelCls} htmlFor="nl-name">
              Nombre
            </label>
            <input
              id="nl-name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputCls}
              placeholder="Ej.: Ana López"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="nl-email">
              Correo
            </label>
            <input
              id="nl-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
              placeholder="Ej.: nombre@correo.com"
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="nl-phone">
              Teléfono
            </label>
            <input
              id="nl-phone"
              name="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
              placeholder="Ej.: 664 123 4567"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="nl-canal">
                Medio de contacto
              </label>
              <select
                id="nl-canal"
                name="canal"
                value={canal}
                onChange={(e) => setCanal(e.target.value)}
                className={inputCls}
              >
                <option value="">Sin especificar</option>
                {CANALES_MANUALES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            {canal === "lona" ? (
              <div>
                <label className={labelCls} htmlFor="nl-lona">
                  Número de lona
                </label>
                <input id="nl-lona" name="lona" className={inputCls} placeholder="Ej.: 07" />
              </div>
            ) : (
              <div>
                <label className={labelCls} htmlFor="nl-perfil">
                  Perfil
                </label>
                <select id="nl-perfil" name="perfil" className={inputCls} defaultValue="">
                  <option value="">Sin especificar</option>
                  <option>Inversionista</option>
                  <option>Broker</option>
                  <option>Comprador para vivir</option>
                </select>
              </div>
            )}
          </div>
          <p className="text-[12.5px] text-ink">Nombre y al menos un dato de contacto.</p>
          <CreateButton disabled={!valid} />
        </form>
      </Modal>
    </>
  );
}
