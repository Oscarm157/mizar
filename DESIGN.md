# Vértice — Sistema de diseño

Guía del lenguaje visual del sitio. Léela antes de construir o rediseñar cualquier UI.
El objetivo no es replicar reglas al pie de la letra, es entender el **criterio**: un sitio
que se sienta caro y con intención, no un template plano.

## Dirección de arte

Editorial claro de lujo como base, con **toques dark cinematográficos** en momentos puntuales
(no inversión aleatoria de tema). Lo "caro" lo dan la tipografía grande, el aire, la foto
protagonista y el motion con mesura. No es SaaS plano.

Referentes: Exo Ape, Sequel, 601 Inc., MANNA, INK.

## Tokens (`app/globals.css`)

| Token | Valor | Uso |
|---|---|---|
| `--color-brand` | `#2456e6` | Acento azul de marca |
| `--color-brand-dark` | `#1b46c9` | Hover de brand |
| `--color-brand-light` | `#eef3fd` | Fondos/realces suaves |
| `--color-navy` | `#16203a` | Texto principal, superficies oscuras suaves |
| `--color-ink` | `#5b6678` | Texto secundario |
| `--color-line` | `#e7ecf4` | Bordes hairline |
| `--color-surface` | `#f6f8fb` | Fondo de bandas claras |
| `--color-ink-900` | `#0a1020` | Near-black para bandas/momentos dark |

Tipografía: **Space Grotesk** (display, titulares) + **Inter** (cuerpo). Los titulares usan
`font-display` y escala grande con `tracking-tight`.

## La regla que logra el "wow"

**Cada sección hermana es una FAMILIA DE LAYOUT DISTINTA.** Nunca el mismo grid de tarjetas con
borde repetido una tras otra. Tres secciones con la misma forma (aunque estén "pulidas") se leen
planas. Variar a propósito:

- Banda dark inmersiva con foto a sangre + texto editorial encima.
- Timeline tipográfica de números gigantes en filas a todo ancho.
- Statement asimétrico + matriz reglada (líneas finas, sin tarjetas flotantes).
- Banda dark de números display.
- Galería / bento de imágenes.
- Marquee de logos.
- Data viz interactiva.

Ritmo: alternar claro/oscuro, **nunca dos bandas dark pegadas**.

## Profundidad, no bordecitos

Si algo se siente plano o sin "wow", el arreglo es **estructural** (cambiar la familia de layout),
NO retoques de borde/sombra/radio/esquina. Romper el grid de tarjetas, liderar con imagen grande,
tipografía display, banda dark, motion con propósito.

## Heroes

Variar los heroes entre páginas. **No replicar la fórmula "hero dark + foto 2K a sangre" en
todas**, cansa. Si un hero ya funciona, se conserva y se reestructura el resto de la página
(ej.: `/inversion` mantiene su hero claro con el panel "Nuestro enfoque").

## Motion

Solo la librería **Motion** (`import { ... } from "motion/react"`), sin GSAP (bundle ligero).

- Reusar `components/Reveal.tsx` (variants up/scale/blur, respeta `whileInView`).
- Parallax de hero con `useScroll` / `useTransform`.
- CTA magnético con `useMotionValue` (`components/Magnetic.tsx`), nunca `useState` para valores continuos.
- Marquee con la utilidad CSS `.animate-marquee` (pista con 2 copias).
- **Todo respeta `prefers-reduced-motion`** (`useReducedMotion`).
- Móvil a una columna; imagen de hero con `priority`.

## Imágenes

Las fotos **a sangre (full-bleed) deben ser 2K** o se pixelan. Se generan con Replicate
**`google/nano-banana-pro`** (este modelo sí acepta el parámetro `resolution: "2K"`; el base
`google/nano-banana` NO). Se pasa una foto existente como `image_input` (data URI base64) para
conservar la composición, `aspect_ratio: "16:9"`. Scripts de ejemplo en `scripts/gen-*.mjs`.
Las fotos contenidas (media columna, tiles) pueden quedarse en 1024px.

## Copy

Factual, con datos reales del proyecto. **Cero vendehumos** ("transforma", "potencia", "lleva al
siguiente nivel", "máquina digital", etc. están prohibidos). **Sin em-dashes (—)**: usar comas,
dos puntos o punto. No inventar datos, cifras ni testimonios.

## Componentes canónicos (el "toque" vive aquí — estúdialos antes de construir)

El gusto se ve en cómo están hechos: proporción, aire, escala tipográfica, motion. Imitar de:

- Hero cinematográfico → `components/Hero.tsx` (+ `Magnetic.tsx`, `HeroKpis.tsx`)
- Manifiesto dark con foto a sangre → `components/Differentiators.tsx`
- Timeline tipográfica de números gigantes → `components/ProcessSection.tsx`
- Statement + matriz reglada → `components/LeanModel.tsx`
- Banda dark de números → `components/ResultsBand.tsx`
- Timeline vertical que se pinta al scroll → `components/nosotros/AboutTimeline.tsx`
- Banda dark con gráfica + data viz interactiva → `components/inversion/TrackRecord.tsx`, `components/inversion/Diversificacion.tsx`
- Galería editorial / bento de imágenes → `components/FeaturedProperties.tsx`, `components/portafolio/SectorShowcase.tsx`, `components/inversion/Pipeline.tsx`
- Marquee de logos → `components/TechLogos.tsx`
- Captura de leads (barra sticky + modal) → `components/LeadCapture.tsx`

## Estado del rollout

Rediseñadas con este sistema: **Home (`/`), ficha de propiedad (`/propiedades/[slug]`),
`/portafolio`, `/nosotros`, `/inversion`, `/blog`.**

Pendientes: `/contacto`, segmentos `/comercial` y `/industrial` (`components/segments/*`), y el top
del listado `/propiedades`.

Backend: no iniciado (plan: portar el CRM de BG Group).

## Preview

```bash
npx next build
npx next start -H 0.0.0.0 -p 3100
```

En el VPS usar el build de producción, no `next dev` (hidratación rota). Matar el `next-server`
viejo antes de relanzar.
