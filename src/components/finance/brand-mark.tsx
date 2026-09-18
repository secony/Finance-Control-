import { BarChart3, CircleDollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn('relative inline-grid size-8 shrink-0 place-items-center text-primary', className)} aria-hidden="true">
      <span className="absolute inset-0 rounded-full border border-current border-r-transparent" />
      <BarChart3 className="size-4" strokeWidth={1.75} />
      <CircleDollarSign className="absolute -bottom-1 -right-1 size-3.5 fill-background stroke-primary" strokeWidth={1.75} />
    </span>
  );
}