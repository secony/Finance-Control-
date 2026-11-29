import type { LucideIcon } from 'lucide-react';

export function EmptyState({ icon: Icon, title, sub }: { icon: LucideIcon; title: string; sub?: string }) {
  return (
    <div className="animate-in fade-in flex flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center duration-300 motion-reduce:animate-none">
      <span aria-hidden="true" className="mb-4 grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
        <Icon className="size-6" strokeWidth={1.75} />
      </span>
      <p className="font-display text-base font-semibold">{title}</p>
      {sub ? <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{sub}</p> : null}
    </div>
  );
}
