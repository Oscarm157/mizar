// Logo Mizar Credit: estrella de 8 rayos (marca de Mizar) + wordmark.
// Reconstruido en SVG a partir del logo original para que pese 0 KB extra y
// escale nítido. TODO(cliente): sustituir por el vector oficial cuando llegue.

const AXIS = [0, 90, 180, 270];
const DIAG = [45, 135, 225, 315];

export function LogoMark({ className = "h-8 w-8", color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden fill={color}>
      {AXIS.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <rect x="-9" y="-60" width="18" height="18" />
          <rect x="-9" y="-93" width="18" height="18" />
        </g>
      ))}
      {DIAG.map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <rect x="-9" y="-58" width="18" height="18" />
          <rect x="-9" y="-89" width="18" height="18" />
        </g>
      ))}
      <path
        fillRule="evenodd"
        d="M-11-27h22l16 16v22l-16 16h-22l-16-16v-22zM0-10a10 10 0 1 0 0.01 0z"
      />
    </svg>
  );
}

export default function Logo({
  dark = false,
  className = "",
}: {
  dark?: boolean;
  className?: string;
}) {
  const text = dark ? "text-white" : "text-navy";
  return (
    <span className={`inline-flex items-center gap-2 ${text} ${className}`} aria-label="Mizar Credit">
      <LogoMark className="h-8 w-8 sm:h-9 sm:w-9" />
      <span className="flex flex-col leading-none">
        <span className="text-[1.55rem] font-bold tracking-[-0.04em] sm:text-[1.7rem]">mizar</span>
        <span className={`-mt-0.5 text-[0.78rem] font-medium tracking-tight ${dark ? "text-lavender" : "text-navy/80"}`}>
          Credit
        </span>
      </span>
    </span>
  );
}
