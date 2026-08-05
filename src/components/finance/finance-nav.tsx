import { CalendarDays, CalendarSync, FileBarChart, Home, Landmark, LayoutDashboard, Target } from 'lucide-react';
import { MESES_IDS, MESES_NOMES, type MesId } from '@/lib/finance/constants';
import { cn } from '@/lib/utils';

export type ViewId = 'inicio' | 'anual' | 'goals' | 'fixos' | 'relatorios' | 'contas' | MesId;



interface NavProps {
  view: ViewId;
  onSelect: (v: ViewId) => void;
  mesesPreenchidos: Record<string, boolean>;
}

function NavButton({
  active, onClick, children, icon: Icon, right,
}: {
  active: boolean; onClick: () => void; children: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>; right?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
        active
          ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground',
      )}
    >
      {Icon ? <Icon className="size-4 shrink-0" /> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {right}
    </button>
  );
}

export function FinanceNav({ view, onSelect, mesesPreenchidos }: NavProps) {
  return (
    <nav className="flex flex-col gap-1 p-3">
      <span className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Visão Geral
      </span>
      <NavButton icon={Home} active={view === 'inicio'} onClick={() => onSelect('inicio')}>
        Início
      </NavButton>
      <NavButton icon={LayoutDashboard} active={view === 'anual'} onClick={() => onSelect('anual')}>
        Resumo Anual
      </NavButton>


      <span className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Meses
      </span>
      {MESES_IDS.map((id, i) => (
        <NavButton
          key={id}
          icon={CalendarDays}
          active={view === id}
          onClick={() => onSelect(id)}
          right={
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                mesesPreenchidos[id] ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground',
              )}
            >
              {mesesPreenchidos[id] ? '✓' : '—'}
            </span>
          }
        >
          {MESES_NOMES[i]}
        </NavButton>
      ))}

      <span className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        Planejamento
      </span>
      <NavButton icon={Target} active={view === 'goals'} onClick={() => onSelect('goals')}>
        Metas &amp; Objetivos
      </NavButton>
      <NavButton icon={CalendarSync} active={view === 'fixos'} onClick={() => onSelect('fixos')}>
        Fixos
      </NavButton>
      <NavButton icon={FileBarChart} active={view === 'relatorios'} onClick={() => onSelect('relatorios')}>
        Relatórios
      </NavButton>
      <NavButton icon={Landmark} active={view === 'contas'} onClick={() => onSelect('contas')}>
        Contas conectadas
      </NavButton>

    </nav>
  );
}
