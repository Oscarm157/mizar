# Criterios de aceptación: sitio Mizar Credit

Lista de verificación para cada ronda de revisión. Cada criterio se marca solo
con evidencia (build, captura, petición real, consulta a la DB).

## A. Marca y look & feel
- A1. Nombre "Mizar Credit" en todo el sitio (sin "Administradora de Carteras", sin Rentasa/Vértice).
- A2. Paleta navy #011F5B + naranja #DC7437, degradado violeta del sitio actual como acento.
- A3. Se siente corporativo y distinto al Webflow actual, no una copia de Vértice.
- A4. Logo (estrella de 8 puntas + wordmark) se ve nítido en fondo claro y oscuro.

## B. Estructura (pestañas del cliente)
- B1. Navegación: Inicio, Propiedades TOP, Entregas inmediatas, Desarrollos (Los Venados), Terrenos, Cesiones (al final), Contacto.
- B2. Cesiones de derechos en segundo plano: última pestaña, nunca protagonista del home.
- B3. Los Venados es el producto estrella del home (220 lotes, 250 USD/m², 350 comerciales, 10% enganche, 120 meses sin intereses, escriturado, no ejido).
- B4. 32 estados en miniaturas, cada uno con switch on/off y contador manual desde el admin. Sin mapa de colores.
- B5. TOP = propiedades con estrella en el admin, de cualquier tipo.
- B6. Aviso de privacidad conservado con el texto original.
- B7. Redirecciones 301 de las URLs viejas (remates-bancarios-en-*, politicas-de-privacidad, propiedades-top, etc.).

## C. Conversión y navegación (pauta en reels → móvil)
- C1. Móvil primero: 390 px sin scroll horizontal, tipografía ≥ 16 px en inputs, botones ≥ 44 px.
- C2. Barra inferior fija en móvil: WhatsApp / Asesor IA / Calcular / Llamar.
- C3. Calculadora de enganche y mensualidad (precio m² × m², 10%, 120 meses) con proyección de plusvalía y CTA a lead.
- C4. Gamificación ligera: Finder de 3 pasos con progreso y conteo real de opciones.
- C5. Cada sección invita a la siguiente (rail TOP → ficha → calculadora → lead).
- C6. Formulario distingue Broker vs Inversionista (vs Comprador).
- C7. Chatbot tipo ChatGPT que pide datos de forma natural y crea el lead en el CRM.
- C8. Origen del lead: UTMs (TikTok/Meta), ?lona=XX por QR, manual.

## D. Rendimiento y SEO
- D1. `next build` sin errores, `tsc` limpio, lint sin errores.
- D2. Home ISR/estático; imágenes WebP con next/image; chat cargado diferido.
- D3. Metadata, OG image, sitemap y robots con la marca Mizar.
- D4. GA (G-80L5F63NDS, G-F61DJ584ER), GTM-MZ2K3W8D y Meta Pixel 848509526189375 configurables con consentimiento.

## E. Autoadministración y CRM
- E1. Admin de propiedades con todos los campos nuevos: categoría, tipo, estado, desarrollo, manzana/lote, precios, moneda, financiamiento, destacado ★, fotos, asesor.
- E2. Admin de estados: activo, contador, foto, intro.
- E3. Editor en línea de textos e imágenes del home.
- E4. CRM: leads con fuente, perfil (broker/inversionista), asignación, notas, transcripción del chat.
- E5. Usuarios ilimitados (equipo).

## F. Robustez
- F1. Ninguna página truena sin datos (estado sin propiedades, propiedad sin foto).
- F2. 404 y páginas de error con la marca.
- F3. Sin secretos en el repo.
