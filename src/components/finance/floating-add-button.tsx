import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function FloatingAddButton({ onClick }: { onClick: () => void }) {
  const [hidden, setHidden] = useState(false);
  const previousY = useRef(0);

  useEffect(() => {
    previousY.current = Math.max(0, window.scrollY);
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (y <= 16) {
        setHidden(false);
        previousY.current = y;
      } else if (Math.abs(y - previousY.current) >= 8) {
        setHidden(y > previousY.current);
        previousY.current = y;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <Button
      size="icon"
      aria-label="Novo lançamento"
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : 0}
      onClick={onClick}
      className={cn(
        'finance-floating-add fixed right-6 z-40 size-12 rounded-md shadow-overlay transition-transform duration-150 motion-reduce:transition-none lg:hidden',
        hidden && 'finance-floating-add-hidden pointer-events-none',
      )}
    >
      <Plus className="size-5" />
    </Button>
  );
}