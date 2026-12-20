"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import LeadForm from "./LeadForm";

// Formulario de /contacto. Lee ?motivo= (p. ej. el redirect de /vende-tu-casa)
// para preseleccionar el interés sin volver dinámica la página.
const MOTIVOS: Record<string, string> = {
  vender: "Vender mi propiedad",
  lote: "Lote con financiamiento",
  casa: "Casa o departamento con entrega inmediata",
  cesion: "Cesión de derechos",
};

function Inner() {
  const motivo = useSearchParams().get("motivo") ?? "";
  const interes = MOTIVOS[motivo];
  return <LeadForm key={interes ?? "none"} interes={interes} redirectOnDone />;
}

export default function ContactoForm() {
  return (
    <Suspense fallback={<LeadForm redirectOnDone />}>
      <Inner />
    </Suspense>
  );
}
