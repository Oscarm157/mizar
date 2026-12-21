/** Ícono "i" con una explicación corta: aparece al pasar el cursor o al tocarlo. */
export default function InfoTip({ label, tip }: { label: string; tip: string }) {
  return (
    <span className="group/tip relative ml-2 inline-flex align-middle">
      <button
        type="button"
        aria-label={`Qué es ${label}: ${tip}`}
        className="flex h-6 w-6 cursor-help items-center justify-center rounded-full border-2 border-navy/40 text-[0.78rem] font-bold leading-none tracking-normal text-navy"
      >
        i
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full z-20 mt-2 hidden w-64 rounded-xl bg-navy px-3.5 py-2.5 text-left text-[0.85rem] font-medium leading-snug tracking-normal text-white shadow-card-float group-focus-within/tip:block group-hover/tip:block sm:left-0 sm:right-auto sm:w-72"
      >
        {tip}
      </span>
    </span>
  );
}
