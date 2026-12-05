/** Esqueleto de carregamento no formato das telas (cabeçalho, 3 cards e 2 blocos), no lugar de "Carregando…". */
export function PageSkeleton() {
  const bloco = 'animate-pulse bg-muted motion-reduce:animate-none';
  return (
    <div role="status" aria-live="polite" className="mx-auto flex w-full max-w-6xl flex-col gap-6 pt-2">
      <span className="sr-only">Carregando dados…</span>
      <div aria-hidden="true" className={`h-56 rounded-3xl ${bloco}`} />
      <div aria-hidden="true" className="-mt-20 grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 sm:px-6">
        <div className={`h-28 rounded-2xl ${bloco}`} />
        <div className={`h-28 rounded-2xl ${bloco}`} />
        <div className={`col-span-2 h-28 rounded-2xl sm:col-span-1 ${bloco}`} />
      </div>
      <div aria-hidden="true" className="grid gap-4 lg:grid-cols-2">
        <div className={`h-64 rounded-2xl ${bloco}`} />
        <div className={`h-64 rounded-2xl ${bloco}`} />
      </div>
    </div>
  );
}
