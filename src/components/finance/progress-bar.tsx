import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface ProgressBarProps {
  pct: number;
  color?: string;
  className?: string;
  height?: string;
}

/** Barra de progresso com animação de preenchimento ao montar. */
export function ProgressBar({ pct, color = 'var(--foreground)', className, height = 'h-1.5' }: ProgressBarProps) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.max(0, Math.min(100, pct))), 80);
    return () => clearTimeout(t);
  }, [pct]);
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-muted', height, className)}>
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{ width: `${w}%`, background: color }}
      />
    </div>
  );
}
