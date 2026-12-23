import type { NextConfig } from "next";

// Content-Security-Policy de Mizar.
// Cubre los terceros que el sitio carga hoy: Google Analytics / GTM, Meta Pixel,
// el embed de Google Maps (ficha de contacto), Cloudflare Turnstile (anti-bot del
// formulario de lead) y las imágenes servidas desde Vercel Blob.
// PENDIENTE: validar en staging con la consola abierta antes de pasar a producción.
// Si algún recurso queda bloqueado, ajustar la directiva correspondiente, no abrir todo.
const csp = [
  "default-src 'self'",
  // GA/GTM y Meta Pixel inyectan scripts inline; Turnstile carga su widget.
  // TikTok Pixel queda permitido porque GTM puede cargarlo (ellos pautan en TikTok).
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.googletagmanager.com https://connect.facebook.net https://www.google-analytics.com https://analytics.tiktok.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  // data: para inline SVG/blur placeholders, blob: y https: para Vercel Blob y mapas.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // Google Maps embed, Meta Pixel iframe y el challenge de Turnstile.
  // YouTube/Vimeo para el video de cada propiedad y GTM (noscript/preview).
  "frame-src https://www.google.com https://maps.google.com https://www.facebook.com https://challenges.cloudflare.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.googletagmanager.com",
  // Beacons de analítica, verificación de Turnstile y subida/lectura de Vercel Blob.
  // PREVIEW_OPEN_CSP=1 abre connect-src a cualquier https/wss SOLO para revisar con
  // herramientas de anotación (Agentation) en el preview. NUNCA setear en producción.
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://stats.g.doubleclick.net https://googleads.g.doubleclick.net https://www.google.com https://*.tiktok.com https://*.facebook.com https://analytics.tiktok.com https://connect.facebook.net https://www.facebook.com https://challenges.cloudflare.com https://*.blob.vercel-storage.com" +
    (process.env.PREVIEW_OPEN_CSP === "1" ? " https: wss:" : ""),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  // Nota: 'upgrade-insecure-requests' se omite a propósito. En producción HTTPS,
  // HSTS + el hosting (Vercel) ya garantizan HTTPS; con esa directiva el preview
  // por HTTP fuerza los assets de /_next a HTTPS y la página carga sin estilos.
].join("; ");

const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,

  experimental: {
    serverActions: {
      // La portada del blog admite hasta 8 MB (ver CoverImageInput.tsx); el
      // límite default de Next para Server Actions es 1 MB y rechazaba
      // cualquier foto real antes de que corriera el código de validación.
      bodySizeLimit: "10mb",
    },
  },

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400, // 31 días
    // Imágenes de propiedades servidas desde Vercel Blob.
    remotePatterns: [
      { protocol: "https", hostname: "*.blob.vercel-storage.com" },
    ],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },

  async redirects() {
    // URLs del sitio anterior (Webflow) -> estructura nueva, 301 para no perder SEO
    // ni romper anuncios viejos.
    const oldStates: [string, string][] = [
      ["remates-bancarios-jalisco", "jalisco"],
      ["remates-bancarios-queretaro", "queretaro"],
      ["remates-bancarios-quintana-roo", "quintana-roo"],
      ["remates-bancarios-veracruz", "veracruz"],
      ["remates-bancarios-ciudad-de-mexico", "ciudad-de-mexico"],
      ["remates-bancarios-estado-de-mexico", "estado-de-mexico"],
      ["remates-bancarios-en-sinaloa-2", "sinaloa"],
    ];
    return [
      {
        source: "/remates-bancarios-entrega-inmediata",
        destination: "/entregas-inmediatas",
        permanent: true,
      },
      ...oldStates.map(([from, to]) => ({
        source: `/${from}`,
        destination: `/estados/${to}`,
        permanent: true,
      })),
      {
        source: "/remates-bancarios-en-:estado",
        destination: "/estados/:estado",
        permanent: true,
      },
      { source: "/politicas-de-privacidad", destination: "/aviso-de-privacidad", permanent: true },
      // TODO(cliente): confirmar si "Vende tu casa" sigue. Mientras, manda a contacto.
      { source: "/vende-tu-casa", destination: "/contacto?motivo=vender", permanent: false },
      { source: "/propiedades-top", destination: "/top", permanent: true },
    ];
  },
};

export default nextConfig;
