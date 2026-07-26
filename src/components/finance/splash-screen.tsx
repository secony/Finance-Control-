import { Gem } from 'lucide-react';

export function SplashScreen() {
  return (
    <div className="animate-in fade-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-background duration-200">
      <div className="grid size-16 animate-pulse place-items-center rounded-2xl bg-primary/15 text-primary">
        <Gem className="size-8" />
      </div>
      <p className="font-display text-lg font-bold tracking-tight">Controle Financeiro</p>
      <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-1/3 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
      </div>
    </div>
  );
}
