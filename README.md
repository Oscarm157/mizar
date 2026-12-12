# Vértice

Sitio e inmobiliaria comercial e industrial de Vértice (Rentasa): naves, parques
industriales, plazas y terrenos en renta y venta en los corredores principales de
México. Incluye el catálogo público de propiedades, el formulario de leads y un CRM
interno para dar seguimiento.

## Stack

- Next.js 16 (App Router) + React 19
- Tailwind CSS 4
- Motion para animación
- Drizzle ORM sobre Postgres (Neon serverless)
- Vercel Blob para imágenes de propiedades
- Resend para correo de leads
- Zod para validación
- Despliegue en Vercel

## Requisitos

- Node 22 (ver `.nvmrc`). Con `nvm`: `nvm use`.
- Una base Postgres (Neon) y las credenciales de los servicios externos.

## Setup local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea tu archivo de entorno a partir de la plantilla y rellena los valores:
   ```bash
   cp .env.example .env.local
   ```
   Cada variable está documentada en `.env.example`. Las `NEXT_PUBLIC_*` se exponen
   al navegador; el resto solo viven en el servidor.
3. Prepara la base de datos (ver sección siguiente).
4. Levanta el entorno de desarrollo:
   ```bash
   npm run dev
   ```
   El servidor queda en `http://localhost:3100` (escucha en `0.0.0.0`).

## Base de datos

El esquema se gestiona con Drizzle Kit.

```bash
npm run db:generate   # genera migraciones a partir del esquema
npm run db:migrate    # aplica migraciones pendientes
npm run db:push       # empuja el esquema directo (útil en desarrollo)
npm run db:seed       # carga datos de ejemplo
```

`DATABASE_URL` debe apuntar a la base correcta antes de correr cualquiera de estos.

## Scripts

| Script              | Qué hace                                  |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Servidor de desarrollo en el puerto 3100  |
| `npm run build`     | Build de producción                       |
| `npm run start`     | Sirve el build de producción              |
| `npm run lint`      | ESLint                                     |
| `npm run typecheck` | `tsc --noEmit`                            |
| `npm run db:*`      | Tareas de Drizzle (ver arriba)            |

## Seguridad y cabeceras

Las cabeceras HTTP (HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy,
Permissions-Policy y la Content-Security-Policy) se definen en `next.config.ts` y
aplican a todas las rutas. La CSP enumera los terceros que el sitio carga (GA/GTM,
Meta Pixel, Google Maps, Cloudflare Turnstile y Vercel Blob). Si agregas un servicio
externo, ajusta la directiva correspondiente y valida en staging con la consola
abierta antes de subir a producción.

## Deploy en Vercel

1. Vincula el repo al proyecto de Vercel (framework Next.js autodetectado; ver
   también `vercel.json`).
2. Carga todas las variables de `.env.example` en la configuración del proyecto
   (Production y Preview según corresponda).
3. La rama de producción es `main`. Cada push a `main` dispara un deploy de
   producción; cada PR genera un Preview.
4. El workflow `.github/workflows/ci.yml` corre lint, typecheck y build en cada PR y
   en push a `main`. Mantén el build verde antes de mergear.

Cuando se confirme el dominio definitivo del cliente, actualiza `NEXT_PUBLIC_SITE_URL`,
`lib/site.ts` y el redirect `www -> apex` comentado en `next.config.ts`.
