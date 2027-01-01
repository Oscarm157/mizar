"use server";

import { revalidatePath, updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { properties } from "@/lib/schema";
import { requireAdmin } from "@/lib/crm-session";
import { norm } from "@/lib/importar-propiedades";
import { leerTiposPropios, MAX_TIPOS, saveTiposPropios } from "@/lib/tipos-propios";
import { CLASES_TIPO, TIPOS, type ClaseTipo, type TipoInmueble, type TipoPropio } from "@/components/propiedades/data";

export type ResultadoTipo = { ok: boolean; text: string; tipos: TipoPropio[] };

function revisar(nombre: string, tipos: TipoPropio[], propio?: string): string | null {
  if (!norm(nombre)) return "Escribe el nombre del tipo.";
  if (nombre.length > 30) return "El nombre puede tener hasta 30 letras.";
  const igual = [...TIPOS, ...tipos].find((t) => t.value !== propio && norm(t.label) === norm(nombre));
  return igual ? `Ya existe el tipo ${igual.label}.` : null;
}

async function guardar(tipos: TipoPropio[], userId: string) {
  await saveTiposPropios(tipos, userId);
  // El nombre sale en fichas, buscador y en lo que sabe el bot.
  revalidatePath("/", "layout");
  updateTag("catalogo");
}

export async function agregarTipo(nombre: string, clase: ClaseTipo): Promise<ResultadoTipo> {
  const me = await requireAdmin();
  const tipos = await leerTiposPropios();
  const label = String(nombre).replace(/\s+/g, " ").trim();
  const error = revisar(label, tipos) ?? (tipos.length >= MAX_TIPOS ? `Puedes tener hasta ${MAX_TIPOS} tipos propios.` : null);
  if (error || !CLASES_TIPO.some((c) => c.value === clase)) return { ok: false, text: error ?? "Selecciona una categoría.", tipos };
  const base = `${clase}.${norm(label).replace(/ /g, "-")}`;
  let value = base;
  for (let i = 2; tipos.some((t) => t.value === value); i++) value = `${base}-${i}`;
  const next = [...tipos, { value: value as TipoInmueble, label }];
  await guardar(next, me.id);
  return { ok: true, text: `${label} está disponible al registrar una propiedad.`, tipos: next };
}

export async function renombrarTipo(value: string, nombre: string): Promise<ResultadoTipo> {
  const me = await requireAdmin();
  const tipos = await leerTiposPropios();
  const label = String(nombre).replace(/\s+/g, " ").trim();
  const error = revisar(label, tipos, value);
  if (error) return { ok: false, text: error, tipos };
  const next = tipos.map((t) => (t.value === value ? { ...t, label } : t));
  await guardar(next, me.id);
  return { ok: true, text: "Nombre actualizado en todas sus propiedades.", tipos: next };
}

export async function eliminarTipo(value: string): Promise<ResultadoTipo> {
  const me = await requireAdmin();
  const tipos = await leerTiposPropios();
  const usadas = await db.select({ id: properties.id }).from(properties).where(eq(properties.tipo, value as TipoInmueble));
  if (usadas.length) return { ok: false, text: "Hay propiedades con este tipo. Cámbialas a otro antes de eliminarlo.", tipos };
  const next = tipos.filter((t) => t.value !== value);
  await guardar(next, me.id);
  return { ok: true, text: "Tipo eliminado.", tipos: next };
}
