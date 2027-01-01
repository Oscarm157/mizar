import ExcelJS from "exceljs";
import type { TipoPropio } from "@/components/propiedades/data";
import { COLUMNAS, MAX_FILAS, leerCsv, norm, opciones, type Asesor, type Celda } from "@/lib/importar-propiedades";

const NAVY = "FF011F5B";
const NARANJA = "FFB4541F";
const GRIS = "FFBCC6D9";

const letra = (n: number) => {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

type ConValidacion = { dataValidations: { add: (rango: string, v: ExcelJS.DataValidation) => void } };

const EJEMPLOS: Record<string, string | number>[] = [
  {
    title: "Casa en Residencial del Bosque", categoria: "Compra-venta", tipo: "Casa", estado: "Baja California", city: "Tijuana", clave: "CASA01",
    zona: "Residencial del Bosque", moneda: "MXN", precio: 2450000, terrenoM2: 140, construccionM2: 118, recamaras: 3, banos: 2.5, estacionamientos: 2,
    description: "Casa de dos plantas con patio.", features: "Cocina integral; Patio; Escrituras en orden", financiamiento: "No", destacado: "No",
  },
  {
    title: "Lote 14 manzana 3", categoria: "Desarrollos", tipo: "Lote", estado: "Baja California", city: "Tijuana", clave: "LOTE14", moneda: "USD",
    precioM2: 250, terrenoM2: 160, desarrollo: "Nombre del desarrollo", manzana: "3", lote: "14", financiamiento: "Sí", enganchePct: 10, plazoMeses: 120,
  },
  { title: "Terreno en zona industrial", categoria: "Terrenos", tipo: "Terreno", estado: "Sonora", city: "Hermosillo" },
];

function encabezados(ws: ExcelJS.Worksheet) {
  ws.columns = COLUMNAS.map((c) => ({ width: c.ancho }));
  const r = ws.getRow(1);
  r.height = 34;
  COLUMNAS.forEach((c, i) => {
    const cel = r.getCell(i + 1);
    cel.value = c.obligatoria ? `${c.titulo} *` : c.titulo;
    cel.font = { name: "Calibri", bold: true, size: 12, color: { argb: "FFFFFFFF" } };
    cel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: c.obligatoria ? NARANJA : NAVY } };
    cel.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cel.border = { right: { style: "thin", color: { argb: "FFFFFFFF" } } };
  });
  ws.views = [{ state: "frozen", xSplit: 1, ySplit: 1 }];
}

export async function plantillaPropiedades(asesores: Asesor[], propios: TipoPropio[] = []): Promise<ArrayBuffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Mizar Credit";
  const ws = wb.addWorksheet("Propiedades");
  const guia = wb.addWorksheet("Instrucciones");
  const ej = wb.addWorksheet("Ejemplo");
  const listas = wb.addWorksheet("Listas", { state: "hidden" });

  encabezados(ws);
  const ops = opciones(asesores, propios);
  const refs: Record<string, string> = {};
  Object.entries(ops).forEach(([k, vals], i) => {
    const col = letra(i + 1);
    vals.forEach((v, j) => (listas.getCell(`${col}${j + 1}`).value = v.label));
    if (vals.length) refs[k] = `Listas!$${col}$1:$${col}$${vals.length}`;
  });

  const ultima = MAX_FILAS + 1;
  COLUMNAS.forEach((c, i) => {
    const col = letra(i + 1);
    const rango = `${col}2:${col}${ultima}`;
    const ayuda = { showInputMessage: true, promptTitle: c.titulo.slice(0, 32), prompt: c.ayuda.slice(0, 250) };
    const add = (v: ExcelJS.DataValidation) => (ws as unknown as ConValidacion).dataValidations.add(rango, v);
    if (c.lista && refs[c.lista]) {
      add({ type: "list", allowBlank: true, formulae: [refs[c.lista]], showErrorMessage: true, errorStyle: "stop", errorTitle: c.titulo.slice(0, 32), error: "Elige una opción de la lista.", ...ayuda });
    } else if (c.tipo === "numero" || c.tipo === "porcentaje" || c.tipo === "decimal") {
      add({ type: "decimal", operator: "between", allowBlank: true, formulae: [0, c.tipo === "porcentaje" ? 100 : 2000000000], showErrorMessage: true, errorStyle: "stop", errorTitle: c.titulo.slice(0, 32), error: "Escribe solo el número, sin letras ni signos.", ...ayuda });
      ws.getColumn(i + 1).numFmt = c.tipo === "decimal" ? "0.#" : "#,##0";
    } else {
      add({ type: "custom", allowBlank: true, formulae: ["TRUE"], ...ayuda });
      if (c.tipo === "texto") ws.getColumn(i + 1).numFmt = "@";
    }
  });

  encabezados(ej);
  EJEMPLOS.forEach((e, i) => {
    COLUMNAS.forEach((c, j) => {
      const v = e[c.campo];
      if (v !== undefined) ej.getRow(i + 2).getCell(j + 1).value = v;
    });
  });

  guia.columns = [{ width: 28 }, { width: 14 }, { width: 95 }];
  const titulo = (t: string) => {
    const r = guia.addRow([t]);
    r.font = { name: "Calibri", bold: true, size: 14, color: { argb: NAVY } };
    r.height = 26;
  };
  titulo("Cómo llenar la plantilla");
  [
    "Utiliza la hoja Propiedades, con un renglón por propiedad. La hoja Ejemplo es únicamente de consulta y no se registra.",
    "Las columnas naranjas con * son obligatorias. Las azules son opcionales.",
    "En las columnas con lista, elige la opción con la flecha de la celda.",
    `Máximo ${MAX_FILAS} propiedades por archivo. No cambies los títulos de la primera fila.`,
  ].forEach((t, i) => guia.addRow([`${i + 1}. ${t}`]));
  guia.addRow([]);
  titulo("Cómo subir las fotos");
  [
    "Asigna una clave a cada propiedad en la columna Clave de fotos, por ejemplo CASA01.",
    "En tu computadora crea una carpeta con esa misma clave y guarda en ella sus fotos. Crea una carpeta por propiedad, todas dentro de una sola carpeta.",
    "Al subir el Excel en el CRM, elige la carpeta principal: cada foto se asigna a su propiedad. También pueden agregarse una por una en la misma pantalla.",
    "La primera foto por orden de nombre se asigna como portada. Para definirla, nombra el archivo con el número 1.",
  ].forEach((t, i) => guia.addRow([`${i + 1}. ${t}`]));
  guia.addRow([]);
  titulo("Contenido de cada columna");
  const h = guia.addRow(["Columna", "Obligatoria", "Información requerida"]);
  h.eachCell((c) => {
    c.font = { name: "Calibri", bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  });
  COLUMNAS.forEach((c) => {
    const r = guia.addRow([c.titulo, c.obligatoria ? "Sí" : "No", c.ayuda]);
    r.getCell(1).font = { name: "Calibri", bold: true };
    r.getCell(3).alignment = { wrapText: true, vertical: "top" };
    r.eachCell((x) => (x.border = { bottom: { style: "thin", color: { argb: GRIS } } }));
  });

  return (await wb.xlsx.writeBuffer()) as unknown as ArrayBuffer;
}

function celda(c: ExcelJS.Cell): Celda {
  let v: unknown = c.value;
  if (v && typeof v === "object" && "result" in v) v = (v as { result: unknown }).result;
  if (v === null || v === undefined) return { texto: "" };
  if (typeof v === "number") return { texto: String(v), numero: v, porcentaje: /%/.test(c.numFmt ?? "") };
  if (typeof v === "boolean") return { texto: v ? "Sí" : "No" };
  if (v instanceof Date) return { texto: v.toISOString().slice(0, 10) };
  if (typeof v === "object") {
    const o = v as { richText?: { text: string }[]; text?: unknown; hyperlink?: string; error?: string };
    if (o.richText) return { texto: o.richText.map((r) => r.text).join("") };
    if (o.hyperlink && /^https?:/i.test(o.hyperlink)) return { texto: o.hyperlink };
    if (typeof o.text === "string") return { texto: o.text };
    if (o.text && typeof o.text === "object") return { texto: ((o.text as { richText?: { text: string }[] }).richText ?? []).map((r) => r.text).join("") };
    return { texto: o.error ?? "" };
  }
  return { texto: String(v) };
}

/** Devuelve la tabla de la hoja con propiedades, o null si el archivo no se pudo leer. */
export async function leerArchivo(nombre: string, datos: ArrayBuffer): Promise<{ fila: number; celdas: Celda[] }[] | null> {
  if (/\.(csv|txt)$/i.test(nombre)) {
    let texto: string;
    try {
      texto = new TextDecoder("utf-8", { fatal: true }).decode(datos);
    } catch {
      // Excel guarda CSV con la codificación de Windows si no se elige UTF-8.
      texto = new TextDecoder("windows-1252").decode(datos);
    }
    return leerCsv(texto);
  }
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(datos, { ignoreNodes: ["dataValidations", "conditionalFormatting", "drawing", "extLst"] });
  } catch {
    return null;
  }
  const visibles = wb.worksheets.filter((w) => w.state === "visible" && !["ejemplo", "instrucciones"].includes(norm(w.name)));
  const ws = visibles.find((w) => norm(w.name) === "propiedades") ?? visibles[0];
  if (!ws) return null;
  const out: { fila: number; celdas: Celda[] }[] = [];
  const ancho = Math.min(ws.columnCount, 80);
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (out.length > 5000) return;
    out.push({ fila: n, celdas: Array.from({ length: ancho }, (_, i) => celda(row.getCell(i + 1))) });
  });
  return out;
}
