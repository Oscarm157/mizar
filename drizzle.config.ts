import type { Config } from "drizzle-kit";

// drizzle-kit no carga .env.local por sí solo; lo inyectamos aquí (Node 22+).
try {
  process.loadEnvFile(".env.local");
} catch {
  // En CI puede no existir .env.local; se usa el process.env del entorno.
}

export default {
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
} satisfies Config;
