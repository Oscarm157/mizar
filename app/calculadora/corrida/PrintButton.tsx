"use client";

import { Download } from "lucide-react";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-accent">
      <Download className="h-4 w-4" /> Descargar PDF
    </button>
  );
}
