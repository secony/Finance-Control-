import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

interface KpiCardProps {
  label: string;
  value: string;
  tone?: 'default' | 'success' | 'danger' | 'accent';
  sub?: string;
  badge?: { text: string; tone: 'success' | 'danger' };
  className?: string;
}

const toneClass = {
  default: 'text-foreground',
  success: 'text-success',
  danger: 'text-destructive',
  accent: 'text-primary',
};

export function KpiCard({ label, value, tone = 'default', sub, badge, className }: KpiCardProps) {
  return (
    <Card className={cn('flex flex-col gap-1.5 p-4 transition-colors hover:border-primary/40', className)}>
      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <span className={cn('num text-xl font-bold leading-tight sm:text-2xl', toneClass[tone])}>
        {value}
      </span>
      {sub ? <span className="text-xs text-muted-foreground">{sub}</span> : null}
      {badge ? (
        <span
          className={cn(
            'mt-0.5 w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold',
            badge.tone === 'success' ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
          )}
        >
          {badge.text}
        </span>
      ) : null}
    </Card>
  );
}
