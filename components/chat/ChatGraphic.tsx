// Gráficos de apoyo del chat: explican de un vistazo las preguntas básicas
// (qué es una cesión, cómo se paga un lote, qué hace Mizar, qué es plusvalía).
// Mariana los pide con la herramienta show_graphic y el texto solo acompaña.

export const GRAPHIC_IDS = ["cesion", "financiamiento", "mizar", "plusvalia"] as const;
export type GraphicId = (typeof GRAPHIC_IDS)[number];

export function isGraphicId(v: unknown): v is GraphicId {
  return typeof v === "string" && (GRAPHIC_IDS as readonly string[]).includes(v);
}

function Frame({ title, children, note }: { title: string; children: React.ReactNode; note?: string }) {
  return (
    <figure className="mb-2.5 overflow-hidden rounded-xl border-2 border-line bg-white">
      <figcaption className="border-b-2 border-line bg-navy px-3.5 py-2 text-[0.8rem] font-semibold tracking-wide text-white">
        {title}
      </figcaption>
      <div className="px-3.5 py-3">{children}</div>
      {note && <p className="border-t border-line bg-surface px-3.5 py-2 text-[0.74rem] leading-snug text-ink">{note}</p>}
    </figure>
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function IconBanco() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden {...stroke}>
      <path d="M4 12 16 5l12 7M6 12v12M12 12v12M20 12v12M26 12v12M4 26h24" />
    </svg>
  );
}
function IconFirma() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden {...stroke}>
      <path d="M8 4h12l5 5v19H8zM20 4v5h5M12 22c2-4 3-4 4 0s2-2 3-2 1 2 3 2" />
    </svg>
  );
}
function IconCasa() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden {...stroke}>
      <path d="M4 15 16 5l12 10M7 13v14h18V13M13 27v-8h6v8" />
    </svg>
  );
}
function IconLote() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden {...stroke}>
      <path d="M4 10 16 5l12 5-12 5zM4 10v12l12 5 12-5V10M16 15v12M10 12.5v12M22 12.5v12" />
    </svg>
  );
}
function IconDescuento() {
  return (
    <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden {...stroke}>
      <path d="M5 17V6h11l11 11-11 11zM10.5 11.5h.01M13 21l8-8" />
    </svg>
  );
}

function Paso({ n, icon, title, text, last }: { n: number; icon: React.ReactNode; title: string; text: string; last?: boolean }) {
  return (
    <li className="relative flex gap-3 pb-3 last:pb-0">
      {!last && <span className="absolute left-[1.3rem] top-11 h-[calc(100%-2.75rem)] w-0.5 bg-line" aria-hidden />}
      <span className="flex h-[2.7rem] w-[2.7rem] shrink-0 items-center justify-center rounded-full bg-brand-light text-navy">{icon}</span>
      <span className="min-w-0 pt-0.5">
        <span className="block text-[0.84rem] font-bold leading-snug text-navy">
          <span className="text-accent-dark">{n}.</span> {title}
        </span>
        <span className="block text-[0.8rem] leading-snug text-ink">{text}</span>
      </span>
    </li>
  );
}

function Cesion() {
  return (
    <Frame title="Cesión de derechos, en 3 pasos" note="Es de contado y la casa no se puede ver por dentro. La espera va de 10 a 30 meses según la etapa del juicio.">
      <ol>
        <Paso n={1} icon={<IconBanco />} title="Un crédito hipotecario no se pagó" text="El banco inicia un juicio para recuperar la casa." />
        <Paso n={2} icon={<IconFirma />} title="Tú compras los derechos" text="Ante notario tomas el lugar del banco en ese juicio." />
        <Paso n={3} icon={<IconCasa />} title="Termina el juicio y la casa es tuya" text="Se te adjudica la propiedad." last />
      </ol>
      <div className="mt-3 space-y-1.5 border-t border-line pt-3 text-[0.76rem] font-semibold text-navy">
        <div className="flex items-center gap-2">
          <span className="w-[5.6rem] shrink-0">Valor comercial</span>
          <span className="h-3.5 flex-1 rounded bg-line" />
        </div>
        <div className="flex items-center gap-2">
          <span className="w-[5.6rem] shrink-0 text-accent-dark">Lo que pagas</span>
          <span className="flex h-3.5 flex-1">
            <span className="h-full w-[58%] rounded bg-accent" />
          </span>
        </div>
        <p className="pt-0.5 text-[0.74rem] font-normal text-ink">Cuesta menos porque compras antes de que termine el juicio. El descuento cambia en cada propiedad.</p>
      </div>
    </Frame>
  );
}

function Financiamiento() {
  return (
    <Frame title="Plan de pago de un lote en Los Venados" note="Ejemplo con un lote de 160 m² a 250 USD por m². Un asesor confirma precio y disponibilidad.">
      <div className="flex items-baseline justify-between">
        <span className="text-[0.78rem] font-semibold text-ink">Precio del lote</span>
        <span className="text-[1.15rem] font-bold tabular-nums text-navy">40,000 USD</span>
      </div>
      <div className="mt-2 flex h-9 overflow-hidden rounded-lg text-[0.72rem] font-bold text-white">
        <span className="flex w-[18%] items-center justify-center bg-accent">10%</span>
        <span className="flex flex-1 items-center justify-center bg-navy">120 mensualidades</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <div className="rounded-lg border-2 border-accent/50 bg-accent-light px-2.5 py-2">
          <span className="block text-[0.72rem] font-semibold text-accent-dark">Enganche</span>
          <span className="block text-[1rem] font-bold tabular-nums text-navy">4,000 USD</span>
        </div>
        <div className="rounded-lg border-2 border-line bg-brand-light px-2.5 py-2">
          <span className="block text-[0.72rem] font-semibold text-ink">Cada mes, 10 años</span>
          <span className="block text-[1rem] font-bold tabular-nums text-navy">300 USD</span>
        </div>
      </div>
      <p className="mt-2 text-center text-[0.8rem] font-bold text-navy">Sin banco · Sin intereses</p>
    </Frame>
  );
}

function Linea({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <span className="flex h-[2.7rem] w-[2.7rem] shrink-0 items-center justify-center rounded-lg bg-brand-light text-navy">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[0.86rem] font-bold leading-snug text-navy">{title}</span>
        <span className="block text-[0.8rem] leading-snug text-ink">{text}</span>
      </span>
    </li>
  );
}

function Mizar() {
  return (
    <Frame title="Mizar Credit: 3 formas de comprar" note="Más de 15 años vendiendo propiedades en todo México.">
      <ul className="divide-y divide-line">
        <Linea icon={<IconLote />} title="Terrenos a mensualidades" text="10% de enganche y el resto a meses, sin banco ni intereses." />
        <Linea icon={<IconCasa />} title="Casas con entrega inmediata" text="Listas para vivir o rentar, sin esperar obra ni juicio." />
        <Linea icon={<IconDescuento />} title="Cesiones de derechos" text="Propiedades de remate hipotecario, de contado y a menor precio." />
      </ul>
    </Frame>
  );
}

function Plusvalia() {
  const base = 40000;
  const años = [0, 2, 4, 6, 8, 10];
  const vals = años.map((a) => base * Math.pow(1.04, a));
  const max = vals[vals.length - 1];
  return (
    <Frame title="Plusvalía: el aumento de valor de tu terreno" note="Ejemplo con 4% al año. Es una estimación, no una garantía.">
      <div className="flex h-24 items-end gap-1.5" aria-hidden>
        {vals.map((v, i) => (
          <span
            key={años[i]}
            className={`flex-1 rounded-t ${i === vals.length - 1 ? "bg-accent" : "bg-navy/25"}`}
            style={{ height: `${(v / max) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 text-center text-[0.68rem] font-semibold text-ink" aria-hidden>
        {años.map((a) => (
          <span key={a} className="flex-1">{a === 0 ? "Hoy" : `Año ${a}`}</span>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-lg border-2 border-line bg-brand-light px-2.5 py-2">
          <span className="block text-[0.72rem] font-semibold text-ink">Compras hoy en</span>
          <span className="block text-[1rem] font-bold tabular-nums text-navy">40,000 USD</span>
        </div>
        <div className="rounded-lg border-2 border-accent/50 bg-accent-light px-2.5 py-2">
          <span className="block text-[0.72rem] font-semibold text-accent-dark">En 10 años valdría</span>
          <span className="block text-[1rem] font-bold tabular-nums text-navy">cerca de 59,200 USD</span>
        </div>
      </div>
    </Frame>
  );
}

// ---------- Versión ancha (preguntas frecuentes) ----------
// En el chat el gráfico vive en una burbuja angosta; en la página ocupa todo
// el ancho de la respuesta, con las piezas en fila.

function WideBox({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <figure className="mb-4 overflow-hidden sm:rounded-2xl sm:border-2 sm:border-line sm:bg-surface">
      <div className="sm:p-5">{children}</div>
      {note && <p className="mt-2.5 text-[0.88rem] leading-snug text-ink sm:mt-0 sm:border-t-2 sm:border-line sm:bg-white sm:px-5 sm:py-2.5">{note}</p>}
    </figure>
  );
}

function WideCard({ n, icon, title, text }: { n?: number; icon: React.ReactNode; title: string; text: string }) {
  return (
    <li className="flex gap-3.5 rounded-xl border-2 border-line bg-white p-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-light text-navy">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[0.98rem] font-bold leading-snug text-navy">
          {n && <span className="text-accent-dark">{n}. </span>}
          {title}
        </span>
        <span className="mt-1 block text-[0.9rem] leading-snug text-ink">{text}</span>
      </span>
    </li>
  );
}

function WideMizar() {
  return (
    <WideBox>
      <ul className="grid gap-3 md:grid-cols-3">
        <WideCard icon={<IconLote />} title="Terrenos a mensualidades" text="10% de enganche y el resto a meses, sin banco ni intereses." />
        <WideCard icon={<IconCasa />} title="Casas con entrega inmediata" text="Listas para vivir o rentar, sin esperar obra ni juicio." />
        <WideCard icon={<IconDescuento />} title="Cesiones de derechos" text="Propiedades de remate hipotecario, de contado y a menor precio." />
      </ul>
    </WideBox>
  );
}

function WideDato({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border-2 px-4 py-3 ${accent ? "border-accent/50 bg-accent-light" : "border-line bg-white"}`}>
      <span className={`block text-[0.86rem] font-semibold ${accent ? "text-accent-dark" : "text-ink"}`}>{label}</span>
      <span className="mt-0.5 block text-[1.35rem] font-bold tabular-nums leading-tight text-navy">{value}</span>
    </div>
  );
}

function WideFinanciamiento() {
  return (
    <WideBox note="Ejemplo con un lote de 160 m² a 250 USD por m², sin banco y sin intereses. Un asesor confirma precio y disponibilidad.">
      <div className="grid gap-3 md:grid-cols-3">
        <WideDato label="Precio del lote" value="40,000 USD" />
        <WideDato label="Enganche (10%)" value="4,000 USD" accent />
        <WideDato label="Cada mes, durante 10 años" value="300 USD" />
      </div>
      <div className="mt-3 flex h-10 overflow-hidden rounded-lg text-[0.8rem] font-bold text-white sm:text-[0.86rem]">
        <span className="flex w-[14%] min-w-[4.5rem] items-center justify-center bg-accent">10% hoy</span>
        <span className="flex flex-1 items-center justify-center bg-navy px-2 text-center leading-tight">
          <span className="sm:hidden">120 mensualidades fijas</span>
          <span className="hidden sm:inline">El resto en 120 mensualidades fijas</span>
        </span>
      </div>
    </WideBox>
  );
}

function WideCesion() {
  return (
    <WideBox note="Es de contado y la casa no se puede ver por dentro. La espera va de 10 a 30 meses según la etapa del juicio.">
      <ol className="grid gap-3 md:grid-cols-3">
        <WideCard n={1} icon={<IconBanco />} title="Un crédito hipotecario no se pagó" text="El banco inicia un juicio para recuperar la casa." />
        <WideCard n={2} icon={<IconFirma />} title="Tú compras los derechos" text="Ante notario tomas el lugar del banco en ese juicio." />
        <WideCard n={3} icon={<IconCasa />} title="Termina el juicio y la casa es tuya" text="Se te adjudica la propiedad." />
      </ol>
      <div className="mt-3 grid items-center gap-x-5 gap-y-2 rounded-xl border-2 border-line bg-white p-4 md:grid-cols-[1fr_1.1fr]">
        <div className="space-y-2 text-[0.88rem] font-semibold text-navy">
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0">Valor comercial</span>
            <span className="h-4 flex-1 rounded bg-line" />
          </div>
          <div className="flex items-center gap-3">
            <span className="w-28 shrink-0 text-accent-dark">Lo que pagas</span>
            <span className="flex h-4 flex-1">
              <span className="h-full w-[58%] rounded bg-accent" />
            </span>
          </div>
        </div>
        <p className="text-[0.9rem] leading-snug text-ink">
          Cuesta menos porque compras antes de que termine el juicio. El descuento cambia en cada propiedad.
        </p>
      </div>
    </WideBox>
  );
}

export default function ChatGraphic({ id, wide }: { id: GraphicId; wide?: boolean }) {
  if (wide) {
    if (id === "cesion") return <WideCesion />;
    if (id === "financiamiento") return <WideFinanciamiento />;
    if (id === "mizar") return <WideMizar />;
  }
  if (id === "cesion") return <Cesion />;
  if (id === "financiamiento") return <Financiamiento />;
  if (id === "mizar") return <Mizar />;
  return <Plusvalia />;
}
