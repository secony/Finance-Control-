import { Link, useLocation } from '@tanstack/react-router';
import { CalendarDays, Ellipsis, Home, Plus, Target } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  ano?: number;
  /** Mês corrente, 1 a 12. */
  mesAtual: number;
  onNovo: () => void;
  onMais: () => void;
}

type Dest = { to: '/' | '/metas' } | { to: '/mes/$mes'; params: { mes: string } };

const base = 'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55';

function Aba({
  dest, ano, ativo, icon: Icon, children,
}: { dest: Dest; ano?: number; ativo: boolean; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <Link
      {...(dest as { to: '/' })}
      search={{ ano }}
      aria-current={ativo ? 'page' : undefined}
      className={cn(base, ativo ? 'text-primary' : 'text-muted-foreground')}
    >
      <Icon className="size-5" />
      {children}
    </Link>
  );
}

/** Navegação inferior do celular, com o botão de novo lançamento no centro. Some no desktop. */
export function BottomNav({ ano, mesAtual, onNovo, onMais }: Props) {
  const pathname = useLocation({ select: (l) => l.pathname });
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2">
        <Aba dest={{ to: '/' }} ano={ano} ativo={pathname === '/'} icon={Home}>Início</Aba>
        <Aba dest={{ to: '/mes/$mes', params: { mes: String(mesAtual) } }} ano={ano} ativo={pathname.startsWith('/mes/')} icon={CalendarDays}>Mês</Aba>
        <div className="flex justify-center">
          <button
            type="button" onClick={onNovo} aria-label="Novo lançamento"
            className="-mt-5 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-overlay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55"
          >
            <Plus className="size-6" />
          </button>
        </div>
        <Aba dest={{ to: '/metas' }} ano={ano} ativo={pathname === '/metas'} icon={Target}>Metas</Aba>
        <button type="button" onClick={onMais} className={cn(base, 'text-muted-foreground')}>
          <Ellipsis className="size-5" />
          Mais
        </button>
      </div>
    </nav>
  );
}
