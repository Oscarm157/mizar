"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Mapa de Google incrustado. Google lo dibuja al tamaño que tiene el recuadro
 * cuando carga y no siempre se reajusta; por eso se monta ya con el recuadro
 * medido y se vuelve a cargar si el ancho cambia (girar el teléfono, cambiar
 * el tamaño de la ventana).
 */
export default function MapFrame({ src, title, locked }: { src: string; title: string; locked: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      setWidth((cur) => (Math.abs(cur - w) > 24 ? w : cur));
    };
    measure();
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, 250);
    });
    ro.observe(el);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={box} className="h-full w-full">
      {width > 0 && (
        <iframe
          key={width}
          src={src}
          title={title}
          // En zona aproximada el mapa queda fijo: si se pudiera mover, el círculo dejaría de coincidir.
          className={`block h-full w-full ${locked ? "pointer-events-none" : ""}`}
          loading="lazy"
          sandbox="allow-scripts allow-same-origin allow-popups"
          referrerPolicy="no-referrer-when-downgrade"
          style={{ border: 0 }}
          tabIndex={locked ? -1 : undefined}
        />
      )}
    </div>
  );
}
