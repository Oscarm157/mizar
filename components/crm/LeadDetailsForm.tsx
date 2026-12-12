"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Loader2, Pencil, User, ClipboardList } from "lucide-react";
import type { LeadQualification, LeadSource } from "@/lib/schema";
import { SectionHead } from "./SectionHead";

type Values = {
  name: string | null;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  qualification: LeadQualification | null;
  valueAmount: number | null;
};

const QUAL_FIELDS: { key: keyof LeadQualification; label: string; textarea?: boolean }[] = [
  { key: "perfil", label: "Perfil (inversionista, broker, comprador)" },
  { key: "interes", label: "Interés" },
  { key: "propiedad", label: "Propiedad" },
  { key: "ubicacion", label: "Ubicación" },
  { key: "presupuesto", label: "Presupuesto" },
  { key: "formaPago", label: "Forma de pago" },
  { key: "urgencia", label: "Urgencia" },
  { key: "empresa", label: "Empresa / inmobiliaria" },
  { key: "resumen", label: "Resumen del chat", textarea: true },
  { key: "mensaje", label: "Mensaje", textarea: true },
];

const SOURCE_LABEL: Record<LeadSource, string> = { form: "Formulario", chat: "Asesor IA (chat)", manual: "Manual" };
const mxn = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-[14px] text-navy outline-none transition-colors focus:border-brand";
const labelCls = "mb-1 block text-[12.5px] font-medium text-ink";
const legendCls = "mb-3 text-[13.5px] font-semibold text-navy";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
    >
      {pending ? (
        <Loader2 className="size-3.5 animate-spin" strokeWidth={2} />
      ) : (
        <Check className="size-3.5" strokeWidth={2} />
      )}
      {pending ? "Guardando…" : "Guardar"}
    </button>
  );
}

function Prop({ label, value }: { label: string; value: string | null }) {
  const has = value != null && value.trim() !== "";
  return (
    <div className="flex gap-3 py-2.5">
      <dt className="w-[104px] shrink-0 text-[13px] text-ink">{label}</dt>
      <dd
        className={`min-w-0 flex-1 break-words text-[13.5px] font-medium ${
          has ? "text-navy" : "text-ink/50"
        }`}
      >
        {has ? value : "Sin definir"}
      </dd>
    </div>
  );
}

export function LeadDetailsForm({
  action,
  lead,
  editable = true,
}: {
  action: (formData: FormData) => Promise<void>;
  lead: Values;
  editable?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const q = lead.qualification ?? {};

  if (!editing) {
    return (
      <div>
        {editable && (
          <div className="mb-3 flex justify-end">
            <button
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-navy transition-colors hover:bg-surface"
            >
              <Pencil className="size-3.5" strokeWidth={2} />
              Editar
            </button>
          </div>
        )}
        <SectionHead icon={User} title="Contacto" />
        <dl className="divide-y divide-line">
          <Prop label="Nombre" value={lead.name} />
          <Prop label="Correo" value={lead.email} />
          <Prop label="Teléfono" value={lead.phone} />
          <Prop label="Origen" value={SOURCE_LABEL[lead.source]} />
          <Prop
            label="Valor estimado"
            value={lead.valueAmount != null ? mxn.format(lead.valueAmount) : null}
          />
        </dl>

        <div className="mt-6">
          <SectionHead icon={ClipboardList} title="Calificación" />
        </div>
        <dl className="divide-y divide-line">
          {QUAL_FIELDS.map((f) => (
            <Prop key={f.key} label={f.label} value={q[f.key] ?? null} />
          ))}
        </dl>
      </div>
    );
  }

  return (
    <form
      action={async (fd) => {
        try {
          await action(fd);
          setEditing(false);
        } catch {
          alert("No se pudo guardar. Revisa los campos e intenta de nuevo.");
        }
      }}
      className="flex flex-col"
    >
      <div className="max-h-[56vh] space-y-5 overflow-y-auto pr-2">
        <fieldset className="space-y-3">
          <legend className={legendCls}>Contacto</legend>
          <div>
            <label className={labelCls} htmlFor="ld-name">
              Nombre
            </label>
            <input id="ld-name" name="name" defaultValue={lead.name ?? ""} className={inputCls} />
          </div>
          <div>
            <label className={labelCls} htmlFor="ld-email">
              Correo
            </label>
            <input
              id="ld-email"
              name="email"
              type="email"
              defaultValue={lead.email ?? ""}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ld-phone">
              Teléfono
            </label>
            <input id="ld-phone" name="phone" defaultValue={lead.phone ?? ""} className={inputCls} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls} htmlFor="ld-source">
                Origen
              </label>
              <select id="ld-source" name="source" defaultValue={lead.source} className={inputCls}>
                <option value="form">Formulario</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div>
              <label className={labelCls} htmlFor="ld-value">
                Valor estimado (MXN)
              </label>
              <input
                id="ld-value"
                name="valueAmount"
                inputMode="numeric"
                defaultValue={lead.valueAmount != null ? String(lead.valueAmount) : ""}
                placeholder="$ 0"
                className={`${inputCls} tabular-nums`}
              />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className={legendCls}>Calificación</legend>
          {QUAL_FIELDS.map((f) => (
            <div key={f.key}>
              <label className={labelCls} htmlFor={`ld-${f.key}`}>
                {f.label}
              </label>
              {f.textarea ? (
                <textarea
                  id={`ld-${f.key}`}
                  name={f.key}
                  rows={3}
                  defaultValue={q[f.key] ?? ""}
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              ) : (
                <input
                  id={`ld-${f.key}`}
                  name={f.key}
                  defaultValue={q[f.key] ?? ""}
                  className={inputCls}
                />
              )}
            </div>
          ))}
        </fieldset>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg border border-line bg-white px-3.5 py-2 text-[13px] font-medium text-navy transition-colors hover:bg-surface"
        >
          Cancelar
        </button>
        <SaveButton />
      </div>
    </form>
  );
}
