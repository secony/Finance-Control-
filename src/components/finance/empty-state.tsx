import type { LucideIcon } from 'lucide-react';

export function EmptyState({ icon: Icon, title, sub }: { icon: LucideIcon; title: string; sub?: string }) {
  return (
    <div className="animate-in fade-in flex flex-col items-center border-y border-border px-6 py-14 text-center duration-300">
      <Icon className="mb-4 size-7 text-muted-foreground" strokeWidth={1.5} />
      <p className="font-display text-base font-semibold">{title}</p>
      {sub ? <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{sub}</p> : null}
    </div>
  );
}
