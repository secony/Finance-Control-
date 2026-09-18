import { BrandMark } from './brand-mark';

export function SplashScreen() {
  return (
    <div className="animate-in fade-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-background duration-200">
      <BrandMark className="size-14 animate-pulse" />
      <div className="text-center">
        <p className="font-display text-lg font-semibold">Controle Financeiro</p>
        <p className="mt-1 text-xs text-muted-foreground">Organizando seu livro-caixa</p>
      </div>
      <div className="h-px w-36 overflow-hidden bg-border">
        <div className="h-full w-1/3 animate-[pulse_1.2s_ease-in-out_infinite] bg-primary" />
      </div>
    </div>
  );
}
