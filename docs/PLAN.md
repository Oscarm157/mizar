# Plan de trabajo Mizar Credit

Orden acordado con Oscar: **primero UX/UI completo, después datos**. Mientras
se define el diseño, las páginas leen el catálogo que ya existe (importado del
respaldo de Webflow) y no se toca el modelo de datos salvo que el diseño lo
exija. Si una pantalla necesita un dato nuevo, se anota aquí en "Pendiente de
datos" en vez de cambiar la base a medio diseño.

## Fase 1 · UX/UI (hecha: sitio público, admin y CRM)

Dirección visual (evolución del sitio actual, no reemplazo):

- **Base reconocible:** la del sitio de Webflow que al cliente le gusta. Hero
  navy con persona real ("chatea con nosotros"), tarjetas de propiedad con
  foto y estado, precio de remate tachado, tiras verticales de estados con
  foto y número grande, "¿Cómo funciona?" con pasos + ejemplo de inversión.
- **Lo nuevo:** navy #011F5B y naranja #DC7437 únicamente (sin violeta),
  Los Venados y la calculadora como protagonistas, chat como entrada
  principal, barra inferior en celular.
- **Fuera (AI slop):** degradados con líneas decorativas, tarjetas de cristal,
  chips "NUEVO", etiquetas en mayúsculas espaciadas sobre cada sección, tiras
  de cifras gigantes, iconos de destellos, patrones de relleno, cajas de color
  sin foto.
- **Regla:** cada sección lleva foto real o un dato útil; nada decorativo.

Pantallas, en este orden:

1. Inicio (móvil primero)
2. Los Venados / Desarrollos
3. Ficha de propiedad
4. Listados (TOP, Entregas inmediatas, Terrenos, Cesiones, Estados)
5. Contacto, gracias, 404, aviso
6. Chat y formulario (flujo completo en celular)
7. Admin: formulario de propiedad, estados, editor en línea
8. CRM: tablero, lead, dashboard

Cada pantalla pasa 3 rondas: captura móvil 390 px y escritorio 1440 px →
comparar contra `docs/CRITERIOS.md` y contra el sitio original → corregir.

## Fase 2 · Datos y producción

Estado: producción en https://mizar-mu.vercel.app con Neon y variables en
Vercel (leads y admin probados). El dominio actual sigue en uso: se conecta al
final, cuando el cliente apruebe el sitio nuevo.

- Pendiente: token de Blob (fotos desde el admin), llave de Anthropic (chat),
  Resend (aviso de lead por correo).
- Importación final del inventario y fotos de Los Venados.
- Pruebas de punta a punta de leads (formulario, chat, lona, UTMs) en prod.
- Al final, tras la aprobación del cliente: dominio, redirecciones 301
  verificadas, NEXT_PUBLIC_SITE_URL, Search Console, GTM/Pixel en vivo.

## Pendiente de datos (lo pide el diseño, se resuelve en fase 2)

- Fotos y plano de Los Venados (hoy se usa marcador).
- Teléfono/WhatsApp correcto (665 142 04 21 vs 800 233 00 99).
- Logo vectorial oficial de Mizar Credit.
- Razón social para el aviso de privacidad.

## Preguntas abiertas al cliente

- ¿Se queda "Vende tu casa"?
- FAQ real de terrenos.
- Respaldo del "más de 15 años".
