// Estrella Mizar como SVG en texto, para íconos e imágenes OG (ImageResponse
// acepta <img src="data:..."> pero no componentes con transform anidados).
// Misma geometría que components/Logo.tsx.
export function markSvg(color = "#ffffff", bg?: string): string {
  const rays = [0, 90, 180, 270]
    .map((a) => `<g transform="rotate(${a})"><rect x="-9" y="-60" width="18" height="18"/><rect x="-9" y="-93" width="18" height="18"/></g>`)
    .concat(
      [45, 135, 225, 315].map(
        (a) => `<g transform="rotate(${a})"><rect x="-9" y="-58" width="18" height="18"/><rect x="-9" y="-89" width="18" height="18"/></g>`
      )
    )
    .join("");
  const back = bg ? `<rect x="-100" y="-100" width="200" height="200" rx="44" fill="${bg}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">${back}<g fill="${color}">${rays}<path fill-rule="evenodd" d="M-11-27h22l16 16v22l-16 16h-22l-16-16v-22zM0-10a10 10 0 1 0 0.01 0z"/></g></svg>`;
}

export function markDataUri(color?: string, bg?: string): string {
  return `data:image/svg+xml;base64,${Buffer.from(markSvg(color, bg)).toString("base64")}`;
}
