"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ExternalLink, Printer } from "lucide-react";
import type { GuiaImagen, GuiaMarca, GuiaPaso, GuiaTema } from "@/lib/guia";

const src = (id: string) => `/img/guia/${id}.webp`;

/** Número junto a la zona (no encima), para no tapar lo que hay que leer. */
function Numero({
  n,
  marca: m,
  lado,
  activo,
  onClick,
}: {
  n: number;
  marca: GuiaMarca;
  lado?: GuiaPaso["lado"];
  activo?: boolean;
  onClick?: () => void;
}) {
  const [x, y, mover] =
    lado === "arriba"
      ? [m.x + m.w / 2, m.y, "-translate-x-1/2 -translate-y-[calc(100%+3px)]"]
      : lado === "abajo"
        ? [m.x + m.w / 2, m.y + m.h, "-translate-x-1/2 translate-y-[3px]"]
        : lado === "derecha"
          ? [m.x + m.w, m.y + m.h / 2, "translate-x-[3px] -translate-y-1/2"]
          : [m.x, m.y + m.h / 2, "-translate-x-[calc(100%+3px)] -translate-y-1/2"];
  const cls = `absolute grid place-items-center rounded-full border-2 border-white font-bold leading-none text-white shadow-md ${mover} ${
    activo ? "z-20 size-7 bg-accent text-[0.8rem] print:size-5 print:text-[0.65rem]" : "z-10 hidden size-[1.35rem] bg-navy text-[0.7rem] lg:grid"
  }`;
  const style = { left: `${x}%`, top: `${y}%` };
  return onClick ? (
    <button type="button" onClick={onClick} aria-label={`Paso ${n}`} className={`${cls} cursor-pointer`} style={style}>
      {n}
    </button>
  ) : (
    <span className={cls} style={style}>{n}</span>
  );
}

function Captura({
  tema,
  img,
  paso,
  setPaso,
  zoom,
}: {
  tema: GuiaTema;
  img: GuiaImagen;
  paso: number;
  setPaso: (n: number) => void;
  zoom: number;
}) {
  const m = img.marcas[paso];
  // La captura se acerca a la zona del paso, más en el celular, para que se lea.
  const z = zoom < 2 && m.w > 70 ? 1 : Math.max(zoom < 2 ? 1 : 1.6, Math.min(zoom, 84 / m.w, 84 / m.h));
  // Centra la zona; si no cabe entera, muestra su inicio.
  const mover = (ini: number, largo: number) =>
    Math.min(0, Math.max(100 - 100 * z, largo * z > 88 ? 12 - ini * z : 50 - (ini + largo / 2) * z));
  return (
    <div
      className="relative overflow-hidden rounded-2xl border-2 border-line bg-white"
      style={{ aspectRatio: `${img.ancho} / ${img.alto}` }}
    >
      <div
        className="absolute transition-all duration-300 motion-reduce:transition-none"
        style={{ width: `${100 * z}%`, height: `${100 * z}%`, left: `${mover(m.x, m.w)}%`, top: `${mover(m.y, m.h)}%` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src(tema.id)} alt={`Pantalla: ${tema.titulo}`} className="absolute inset-0 h-full w-full" />
        <span
          aria-hidden
          className="absolute rounded-lg border-[3px] border-accent shadow-[0_0_0_2000px_rgba(1,31,91,0.38)] transition-all duration-300 motion-reduce:transition-none"
          style={{ left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%` }}
        />
        {img.marcas.map((x, i) => (
          <Numero key={i} n={i + 1} marca={x} lado={tema.pasos[i].lado} activo={i === paso} onClick={() => setPaso(i)} />
        ))}
      </div>
    </div>
  );
}

export function Guia({ temas, imagenes, inicial }: { temas: GuiaTema[]; imagenes: Record<string, GuiaImagen>; inicial: string }) {
  const [t, setT] = useState(() => Math.max(0, temas.findIndex((x) => x.id === inicial)));
  const [paso, setPaso] = useState(0);
  const [hoja, setHoja] = useState(false);
  const hojaRef = useRef<HTMLDivElement>(null);
  const arriba = useRef<HTMLDivElement>(null);
  const tema = temas[t];
  const img = imagenes[tema.id];
  const ultimo = paso === tema.pasos.length - 1;
  const fin = ultimo && t === temas.length - 1;

  const irA = (i: number, p = 0) => {
    setT(i);
    setPaso(p);
    window.history.replaceState(null, "", `/admin/guia?tema=${temas[i].id}`);
    arriba.current?.scrollIntoView({ block: "nearest" });
  };

  // La hoja para PDF se monta solo al pedirla y espera a que carguen las capturas.
  useEffect(() => {
    if (!hoja) return;
    let vivo = true;
    const imgs = Array.from(hojaRef.current?.querySelectorAll("img") ?? []);
    Promise.all(imgs.map((i) => i.decode().catch(() => undefined))).then(() => {
      if (!vivo) return;
      window.print();
      setHoja(false);
    });
    return () => {
      vivo = false;
    };
  }, [hoja]);

  const destino = tema.href ? { href: tema.href, label: "Abrir esta pantalla" } : tema.ir;
  const abrir = (cls: string) =>
    destino ? (
      <Link
        href={destino.href}
        className={`shrink-0 items-center gap-2 rounded-lg border-2 border-line px-3.5 py-2 text-[0.88rem] font-semibold text-navy transition-colors hover:bg-surface ${cls}`}
      >
        {destino.label} <ExternalLink className="h-4 w-4" />
      </Link>
    ) : null;

  const grupos = [...new Set(temas.map((x) => x.grupo))];

  return (
    <>
      <div className="print:hidden">
        <div ref={arriba} className="mb-5 flex scroll-mt-20 flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">Guía de uso</h1>
          <button
            type="button"
            onClick={() => setHoja(true)}
            disabled={hoja}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border-2 border-line bg-white px-3.5 py-2 text-[0.88rem] font-semibold text-navy transition-colors hover:bg-surface disabled:opacity-60"
          >
            <Printer className="h-4 w-4" /> {hoja ? "Preparando…" : "Guardar en PDF"}
          </button>
        </div>

        <label className="mb-4 block lg:hidden">
          <span className="mb-1.5 block text-[0.88rem] font-semibold text-navy">Tema</span>
          <select
            value={tema.id}
            onChange={(e) => irA(temas.findIndex((x) => x.id === e.target.value))}
            className="w-full rounded-lg border-2 border-line bg-white px-3 py-2.5 text-[1rem] font-semibold text-navy"
          >
            {grupos.map((g) => (
              <optgroup key={g} label={g}>
                {temas.filter((x) => x.grupo === g).map((x) => (
                  <option key={x.id} value={x.id}>{x.titulo}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="overflow-hidden rounded-2xl border-2 border-line bg-white lg:grid lg:grid-cols-[13rem_minmax(0,1fr)]">
          <nav aria-label="Temas de la guía" className="hidden border-r-2 border-line bg-surface p-3 lg:block">
            {grupos.map((g) => (
              <div key={g} className="mb-4 last:mb-0">
                <p className="px-2.5 pb-1.5 text-[0.8rem] font-semibold text-ink">{g}</p>
                <ul className="space-y-0.5">
                  {temas.map((x, i) =>
                    x.grupo === g ? (
                      <li key={x.id}>
                        <button
                          type="button"
                          onClick={() => irA(i)}
                          aria-current={i === t ? "page" : undefined}
                          className={`w-full cursor-pointer rounded-lg px-2.5 py-2 text-left text-[0.9rem] font-semibold leading-snug transition-colors ${
                            i === t ? "bg-navy text-white" : "text-navy hover:bg-white"
                          }`}
                        >
                          {x.titulo}
                        </button>
                      </li>
                    ) : null
                  )}
                </ul>
              </div>
            ))}
          </nav>

          <section className="p-4 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 max-w-2xl">
                <h2 className="hidden font-display text-[1.35rem] font-bold leading-tight text-navy lg:block">{tema.titulo}</h2>
                <p className="text-[0.95rem] leading-relaxed text-ink lg:mt-1.5">{tema.intro}</p>
              </div>
              {abrir("hidden lg:inline-flex")}
            </div>

            <div className="mt-4 grid gap-3 lg:mt-5 xl:gap-5 xl:grid-cols-[minmax(0,1fr)_16rem]">
              <div className="min-w-0">
                <div className="lg:hidden">
                  <Captura tema={tema} img={img} paso={paso} setPaso={setPaso} zoom={2.3} />
                </div>
                <div className="hidden lg:block">
                  <Captura tema={tema} img={img} paso={paso} setPaso={setPaso} zoom={1.8} />
                </div>
              </div>

              <div className="flex flex-col">
                {/* Celular: solo el paso activo, pegado a la captura */}
                <div className="mb-3 flex gap-3 lg:hidden" aria-live="polite">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-[0.82rem] font-bold text-white">{paso + 1}</span>
                  <p className="min-h-[5.5rem] min-w-0 pt-0.5 text-[0.95rem] leading-relaxed text-ink">
                    <strong className="block font-semibold text-navy">{tema.pasos[paso].titulo}</strong>
                    {tema.pasos[paso].texto}
                  </p>
                </div>
                <ol className="hidden lg:block order-2 mt-4 space-y-1.5 xl:order-1 xl:mt-0">
                  {tema.pasos.map((p, i) => (
                    <li key={p.titulo}>
                      <button
                        type="button"
                        onClick={() => setPaso(i)}
                        aria-current={i === paso ? "step" : undefined}
                        className={`flex w-full cursor-pointer gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
                          i === paso ? "border-accent bg-white" : "border-transparent hover:bg-surface"
                        }`}
                      >
                        <span
                          className={`grid size-7 shrink-0 place-items-center rounded-full text-[0.82rem] font-bold text-white ${
                            i === paso ? "bg-accent" : "bg-navy"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 pt-0.5">
                          <span className="block text-[0.95rem] font-semibold leading-snug text-navy">{p.titulo}</span>
                          {i === paso && <span className="mt-1 block text-[0.9rem] leading-relaxed text-ink">{p.texto}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="order-1 flex gap-2 xl:order-2 xl:mt-4 xl:border-t-2 xl:border-line xl:pt-4">
                  <button
                    type="button"
                    disabled={t === 0 && paso === 0}
                    onClick={() => (paso > 0 ? setPaso(paso - 1) : irA(t - 1, temas[t - 1].pasos.length - 1))}
                    aria-label="Paso anterior"
                    className="grid min-h-11 w-12 cursor-pointer place-items-center rounded-lg border-2 border-line text-navy transition-colors hover:bg-surface disabled:cursor-default disabled:opacity-40"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => (fin ? irA(0) : ultimo ? irA(t + 1) : setPaso(paso + 1))}
                    className="inline-flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-[0.9rem] font-semibold text-white transition-colors hover:bg-brand-dark"
                  >
                    <span className="truncate">
                      {fin ? "Volver al inicio" : ultimo ? `Siguiente: ${temas[t + 1].titulo}` : "Siguiente paso"}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>
                {abrir("order-3 mt-3 flex justify-center lg:hidden")}
              </div>
            </div>
          </section>
        </div>
      </div>

      {hoja && (
        <div ref={hojaRef} className="hidden bg-white text-navy print:block">
          <style>{`@page{size:letter portrait;margin:0}@media print{html,body,.crm-main,.min-h-screen{background:#fff!important;padding:0!important}aside,header{display:none!important}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`}</style>
          {temas.map((x, i) => (
            <article key={x.id} className="px-[14mm] py-[12mm]" style={{ breakAfter: i < temas.length - 1 ? "page" : "auto", breakInside: "avoid" }}>
              <p className="flex justify-between border-b-2 border-navy pb-2 text-[0.8rem] font-semibold">
                <span>Mizar Credit · Guía de uso</span>
                <span>{`${x.grupo} · Hoja ${i + 1} de ${temas.length}`}</span>
              </p>
              {i === 0 && (
                <div className="mt-4 border-2 border-line px-4 py-3 text-[0.8rem]">
                  <p>Entra en <strong>{`${window.location.host}/admin`}</strong> con tu correo y tu contraseña.</p>
                  <ol className="mt-2 columns-3 gap-4 leading-relaxed text-ink">
                    {temas.map((y, k) => <li key={y.id}>{`${k + 1}. ${y.titulo}`}</li>)}
                  </ol>
                </div>
              )}
              <h2 className="mt-4 font-display text-[1.4rem] font-bold">{`${i + 1}. ${x.titulo}`}</h2>
              <p className="mt-1 text-[0.88rem] leading-relaxed text-ink">{x.intro}</p>
              <div className="relative mx-auto mt-4 border-2 border-line" style={{ aspectRatio: `${imagenes[x.id].ancho} / ${imagenes[x.id].alto}`, maxHeight: "125mm" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src(x.id)} alt="" className="absolute inset-0 h-full w-full" />
                {imagenes[x.id].marcas.map((m, n) => (
                  <Numero key={n} n={n + 1} marca={m} lado={x.pasos[n].lado} activo />
                ))}
              </div>
              <ol className="mt-4 space-y-2.5">
                {x.pasos.map((p, n) => (
                  <li key={p.titulo} className="flex gap-3 text-[0.85rem] leading-snug">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[0.75rem] font-bold text-white">{n + 1}</span>
                    <span><strong>{p.titulo}.</strong> <span className="text-ink">{p.texto}</span></span>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
