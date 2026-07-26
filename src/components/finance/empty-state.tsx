import type { LucideIcon } from 'lucide-react';

export function EmptyState({ icon: Icon, title, sub }: { icon: LucideIcon; title: string; sub?: string }) {
  return (
    <div className="animate-in fade-in zoom-in-95 flex flex-col items-center rounded-xl border border-dashed border-border bg-card/50 px-6 py-14 text-center duration-300">
      <div className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="size-7" />
      </div>
      <p className="font-display text-base font-bold">{title}</p>
      {sub ? <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{sub}</p> : null}
    </div>
  );
}
