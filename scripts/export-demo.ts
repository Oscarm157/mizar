// Exporta el catálogo publicado y los estados a data/catalogo-demo.json.
// Ese archivo alimenta el sitio cuando no hay DATABASE_URL (previews de
// diseño en Vercel sin base de datos). Uso: npx tsx --env-file=.env.local scripts/export-demo.ts
import { writeFileSync } from "node:fs";
import { getEstados, getProperties } from "../lib/properties";

async function main() {
  const properties = await getProperties();
  const estados = await getEstados();
  writeFileSync("data/catalogo-demo.json", JSON.stringify({ properties, estados }, null, 1) + "\n");
  console.log(`propiedades: ${properties.length}, estados: ${estados.length}`);
  process.exit(0);
}
main();
