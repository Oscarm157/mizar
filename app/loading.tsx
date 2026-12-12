export default function Loading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-5">
        {/* Anillo de marca girando sobre un núcleo brand */}
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 rounded-full border-2 border-line" />
          <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-brand" />
          <div className="absolute inset-[18px] rounded-full bg-brand animate-pulse" />
        </div>
        <p className="text-[0.8rem] font-semibold uppercase tracking-[0.22em] text-ink/60">
          Cargando
        </p>
      </div>
    </main>
  );
}
