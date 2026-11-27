import { ArrowDownLeft, TrendingUp, type LucideIcon } from 'lucide-react';
import { catColor, catIcon } from '@/lib/finance/theme';
import { cn } from '@/lib/utils';

const tinta = (cor: string) => `color-mix(in oklab, ${cor} 16%, transparent)`;

/** Ícone em círculo colorido. Decorativo: o nome da categoria sempre aparece em texto ao lado. */
export function StatIcon({ icon: Icon, color, className }: { icon: LucideIcon; color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}
      style={{ color, backgroundColor: tinta(color) }}
    >
      <Icon className="size-4" />
    </span>
  );
}

export function CategoryIcon({
  categoria, tipo = 'gasto', className,
}: { categoria?: string | null; tipo?: 'gasto' | 'receita' | 'rendimento'; className?: string }) {
  if (tipo === 'gasto') return <StatIcon icon={catIcon(categoria)} color={catColor(categoria)} className={className} />;
  return <StatIcon icon={tipo === 'rendimento' ? TrendingUp : ArrowDownLeft} color="var(--success)" className={className} />;
}
