import { Link } from '@tanstack/react-router';
import { CalendarDays, CalendarSync, FileBarChart, Home, Landmark, LayoutDashboard, Target } from 'lucide-react';
import { MESES_IDS, MESES_NOMES, type MesId } from '@/lib/finance/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export type ViewId = 'inicio' | 'anual' | 'goals' | 'fixos' | 'relatorios' | 'contas' | MesId;

interface NavProps {
  view: ViewId;
  ano?: number;
  onSelect: () => void;
  mesesPreenchidos: Record<string, boolean>;
}

type Dest =
  | { to: '/' | '/anual' | '/metas' | '/fixos' | '/relatorios' | '/contas' }
  | { to: '/mes/$mes'; params: { mes: string } };

function NavLink({
  active, dest, ano, onSelect, children, icon: Icon, right,
}: {
  active: boolean; dest: Dest; ano?: number; onSelect: () => void; children: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>; right?: React.ReactNode;
}) {
  return (
    <Button
      asChild
      variant="ghost"
      className={cn(
        'relative h-9 w-full justify-start gap-2 rounded-sm border-l-2 border-transparent px-3 text-left text-sm font-normal',
        active
          ? 'border-l-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-sidebar-accent/45 hover:text-foreground',
      )}
    >
      <Link {...(dest as { to: '/' })} search={{ ano }} onClick={onSelect} aria-current={active ? 'page' : undefined}>
        {Icon ? <Icon className="size-4 shrink-0" /> : null}
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {right}
      </Link>
    </Button>
  );
}

export function FinanceNav({ view, ano, onSelect, mesesPreenchidos }: NavProps) {
  const p = { ano, onSelect };
  return (
    <nav className="flex flex-col gap-0.5 px-3 py-4">
      <span className="px-3 pb-2 pt-1 text-xs font-medium text-muted-foreground">Visão Geral</span>
      <NavLink {...p} icon={Home} active={view === 'inicio'} dest={{ to: '/' }}>Início</NavLink>
      <NavLink {...p} icon={LayoutDashboard} active={view === 'anual'} dest={{ to: '/anual' }}>Resumo Anual</NavLink>

      <span className="px-3 pb-2 pt-5 text-xs font-medium text-muted-foreground">Meses</span>
      {MESES_IDS.map((id, i) => (
        <NavLink
          {...p}
          key={id}
          icon={CalendarDays}
          active={view === id}
          dest={{ to: '/mes/$mes', params: { mes: String(i + 1) } }}
          right={
            <span className={cn('grid size-4 shrink-0 place-items-center text-[10px] font-semibold',
              mesesPreenchidos[id] ? 'text-success' : 'text-muted-foreground/60')}>
              {mesesPreenchidos[id] ? '✓' : '—'}
            </span>
          }
        >
          {MESES_NOMES[i]}
        </NavLink>
      ))}

      <span className="px-3 pb-2 pt-5 text-xs font-medium text-muted-foreground">Planejamento</span>
      <NavLink {...p} icon={Target} active={view === 'goals'} dest={{ to: '/metas' }}>Metas &amp; Objetivos</NavLink>
      <NavLink {...p} icon={CalendarSync} active={view === 'fixos'} dest={{ to: '/fixos' }}>Fixos</NavLink>
      <NavLink {...p} icon={FileBarChart} active={view === 'relatorios'} dest={{ to: '/relatorios' }}>Relatórios</NavLink>
      <NavLink {...p} icon={Landmark} active={view === 'contas'} dest={{ to: '/contas' }}>Contas conectadas</NavLink>
    </nav>
  );
}
