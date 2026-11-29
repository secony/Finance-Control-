import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** Casca única das telas: mesma largura, mesmo cabeçalho, mesmo respiro. Resolve o alinhamento entre rotas. */
export function PageShell({ title, description, actions, children }: Props) {
  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 mx-auto flex w-full max-w-6xl flex-col gap-6 pb-28 pt-2 duration-300 motion-reduce:animate-none lg:pb-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">{title}</h1>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </header>
      {children}
    </div>
  );
}
