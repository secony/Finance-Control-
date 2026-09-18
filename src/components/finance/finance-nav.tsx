import { CalendarDays, CalendarSync, FileBarChart, Home, Landmark, LayoutDashboard, Target } from 'lucide-react';
import { MESES_IDS, MESES_NOMES, type MesId } from '@/lib/finance/constants';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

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
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className={cn(
        'relative h-9 w-full justify-start gap-2 rounded-sm border-l-2 border-transparent px-3 text-left text-sm font-normal',
        active
          ? 'border-l-sidebar-primary bg-sidebar-accent font-medium text-sidebar-accent-foreground'
          : 'text-muted-foreground hover:bg-sidebar-accent/45 hover:text-foreground',
      )}
    >
      {Icon ? <Icon className="size-4 shrink-0" /> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {right}
    </Button>
  );
}

export function FinanceNav({ view, onSelect, mesesPreenchidos }: NavProps) {
  return (
    <nav className="flex flex-col gap-0.5 px-3 py-4">
      <span className="px-3 pb-2 pt-1 text-xs font-medium text-muted-foreground">
        Visão Geral
      </span>
      <NavButton icon={Home} active={view === 'inicio'} onClick={() => onSelect('inicio')}>
        Início
      </NavButton>
      <NavButton icon={LayoutDashboard} active={view === 'anual'} onClick={() => onSelect('anual')}>
        Resumo Anual
      </NavButton>


      <span className="px-3 pb-2 pt-5 text-xs font-medium text-muted-foreground">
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
                'grid size-4 shrink-0 place-items-center text-[10px] font-semibold',
                mesesPreenchidos[id] ? 'text-success' : 'text-muted-foreground/60',
              )}
            >
              {mesesPreenchidos[id] ? '✓' : '—'}
            </span>
          }
        >
          {MESES_NOMES[i]}
        </NavButton>
      ))}

      <span className="px-3 pb-2 pt-5 text-xs font-medium text-muted-foreground">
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
