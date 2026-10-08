import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, LogOut, Menu } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useFinance } from '@/hooks/use-finance';
import { MESES_IDS, type MesId, type MetaNomeada } from '@/lib/finance/constants';
import { computeMes, computeSaldos } from '@/lib/finance/logic';
import { SplashScreen } from '@/components/finance/splash-screen';
import { AuthScreen } from '@/components/finance/auth-screen';
import { FinanceNav, type ViewId } from '@/components/finance/finance-nav';
import { DashboardView } from '@/components/finance/dashboard-view';
import { AnnualView } from '@/components/finance/annual-view';

import { MonthView } from '@/components/finance/month-view';
import { GoalsView } from '@/components/finance/goals-view';
import { LancamentoModal, type LancamentoEditing } from '@/components/finance/lancamento-modal';
import { MetaMensalModal } from '@/components/finance/meta-mensal-modal';
import { GoalModal } from '@/components/finance/goal-modal';
import { RecorrentesView } from '@/components/finance/recorrentes-view';
import { ReportsView } from '@/components/finance/reports-view';
import { ContasView } from '@/components/finance/contas-view';
import { AjusteSaldoModal } from '@/components/finance/ajuste-saldo-modal';
import { BoasVindasModal } from '@/components/finance/boas-vindas-modal';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BrandMark } from '@/components/finance/brand-mark';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Controle Financeiro — Gastos, Metas e Projeções' },
      { name: 'description', content: 'Controle financeiro pessoal: gastos, receitas, metas e projeções mês a mês.' },
      { property: 'og:title', content: 'Controle Financeiro — Gastos, Metas e Projeções' },
      { property: 'og:description', content: 'Controle financeiro pessoal: gastos, receitas, metas e projeções mês a mês.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap' },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { categoria?: string; tipo?: 'rendimento' } => ({
    categoria: typeof search.categoria === 'string' && search.categoria ? search.categoria : undefined,
    tipo: search.tipo === 'rendimento' ? 'rendimento' : undefined,
  }),
  component: FinancePage,
});

function FinancePage() {
  const f = useFinance();
  const [view, setView] = useState<ViewId>('inicio');
  const [navOpen, setNavOpen] = useState(false);

  const [lancOpen, setLancOpen] = useState(false);
  const [lancEditing, setLancEditing] = useState<LancamentoEditing | null>(null);
  const [metaOpen, setMetaOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalEditing, setGoalEditing] = useState<MetaNomeada | null>(null);
  const [ajusteOpen, setAjusteOpen] = useState(false);
  const [mesRelatorio, setMesRelatorio] = useState<MesId>(MESES_IDS[new Date().getMonth()]);

  const mesesPreenchidos = useMemo(() => {
    const r: Record<string, boolean> = {};
    MESES_IDS.forEach((id) => {
      const c = computeMes(f.data, id);
      r[id] = c.totalEntradas > 0 || c.totalGastos > 0;
    });
    return r;
  }, [f.data]);

  if (!f.authReady) return <SplashScreen />;
  if (!f.uid) return <AuthScreen />;

  const mesCorrente = MESES_IDS[new Date().getMonth()];
  const saldoAtual = computeSaldos(f.data, f.saldoInicial, f.ajustes)[mesCorrente];
  const ehMes = (MESES_IDS as readonly string[]).includes(view);
  const mesAtivo: MesId | null = ehMes ? (view as MesId) : mesCorrente;


  function selectView(v: ViewId) {
    setView(v);
    setNavOpen(false);
  }

  const nav = (
    <FinanceNav view={view} onSelect={selectView} mesesPreenchidos={mesesPreenchidos} />
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      <BoasVindasModal uid={f.uid} />
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex items-center gap-3 border-b border-sidebar-border px-5 py-5">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold">Controle Financeiro</p>
            <p className="truncate text-[11px] text-muted-foreground">{f.email}</p>
          </div>
        </div>
        <ScrollArea className="min-h-0 flex-1">{nav}</ScrollArea>
        <div className="border-t border-sidebar-border p-3">
          <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground"
            onClick={() => supabase.auth.signOut()}>
            <LogOut className="size-4" /> Sair
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-background/92 px-4 py-3 backdrop-blur-md">
          <Sheet open={navOpen} onOpenChange={setNavOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Abrir menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar p-0">
              <SheetTitle className="flex items-center gap-2.5 border-b border-border px-4 py-4 text-left">
                <BrandMark />
                <span className="min-w-0">
                  <span className="block truncate font-display text-sm font-semibold">Controle Financeiro</span>
                  <span className="block truncate text-[11px] font-normal text-muted-foreground">{f.email}</span>
                </span>
              </SheetTitle>
              <ScrollArea className="h-[calc(100vh-8.5rem)]">{nav}</ScrollArea>
              <div className="border-t border-border p-3">
                <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground"
                  onClick={() => supabase.auth.signOut()}>
                  <LogOut className="size-4" /> Sair
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          <div className="hidden min-w-0 lg:block" />
          <span className="min-w-0 truncate font-display text-sm font-semibold lg:hidden">
            Controle Financeiro
          </span>

          <div className="flex shrink-0 items-center border-l border-border pl-2">
            <Button variant="ghost" size="icon" className="size-8 rounded-sm" aria-label="Ano anterior"
              onClick={() => f.setAno((p) => p - 1)}>
              <ChevronLeft className="size-4" />
            </Button>
            <span className="num min-w-14 text-center text-sm font-semibold">{f.ano}</span>
            <Button variant="ghost" size="icon" className="size-8 rounded-sm" aria-label="Próximo ano"
              onClick={() => f.setAno((p) => p + 1)}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            {f.loadError ? (
              <div className="flex flex-col items-center gap-4 py-20 text-center">
                <p className="text-sm text-muted-foreground">Não foi possível carregar seus dados. Verifique sua conexão.</p>
                <Button variant="outline" onClick={() => { f.reload(); }}>Tentar de novo</Button>
              </div>
            ) : f.loading ? (
              <p className="animate-pulse py-20 text-center text-sm text-muted-foreground">Carregando dados…</p>
            ) : view === 'inicio' ? (
              <DashboardView
                uid={f.uid} ano={f.ano} data={f.data} metas={f.metas}
                metasNomeadas={f.metasNomeadas} metasCategorias={f.metasCategorias}
                recorrentes={f.recorrentes} ajustes={f.ajustes} saldoInicial={f.saldoInicial}
                onNovoLancamento={() => { setLancEditing(null); setLancOpen(true); }}
                onVerMes={(m) => setView(m)}
                onConferirSaldo={() => setAjusteOpen(true)}
                onChanged={f.reload}
              />
            ) : view === 'anual' ? (

              <AnnualView
                data={f.data} metas={f.metas} saldoInicial={f.saldoInicial} ajustes={f.ajustes} ano={f.ano}
                onGoToMes={(m) => setView(m)}
              />
            ) : view === 'goals' ? (
              <GoalsView
                ano={f.ano} data={f.data} saldoInicial={f.saldoInicial} ajustes={f.ajustes}
                metasNomeadas={f.metasNomeadas}
                onNova={() => { setGoalEditing(null); setGoalOpen(true); }}
                onEditar={(m) => { setGoalEditing(m); setGoalOpen(true); }}
                onChanged={f.reload}
              />
            ) : view === 'fixos' ? (
              <RecorrentesView
                recorrentes={f.recorrentes}
                onNovo={() => { setLancEditing(null); setLancOpen(true); }}
                onChanged={f.reload}
              />
            ) : view === 'contas' ? (
              <ContasView uid={f.uid} onChanged={f.reload} />
            ) : view === 'relatorios' ? (
              <ReportsView
                ano={f.ano} data={f.data} metas={f.metas} metasNomeadas={f.metasNomeadas}
                ajustes={f.ajustes} saldoInicial={f.saldoInicial}
                mesSelecionado={mesRelatorio} onMesChange={setMesRelatorio}
                onConferirSaldo={() => setAjusteOpen(true)}
              />
            ) : (
              <MonthView
                uid={f.uid} mesId={view as MesId} ano={f.ano} data={f.data} metas={f.metas}
                metasNomeadas={f.metasNomeadas} metasCategorias={f.metasCategorias}
                recorrentes={f.recorrentes} ajustes={f.ajustes} saldoInicial={f.saldoInicial}
                onNovoLancamento={() => { setLancEditing(null); setLancOpen(true); }}
                onEditarLancamento={(e) => { setLancEditing(e); setLancOpen(true); }}
                onEditarMeta={() => setMetaOpen(true)}
                onChanged={f.reload}
              />
            )}
          </div>
        </main>
      </div>

      <LancamentoModal
        open={lancOpen} onOpenChange={setLancOpen} uid={f.uid} ano={f.ano}
        mesId={mesAtivo} editing={lancEditing} onSaved={f.reload}
      />
      <MetaMensalModal
        open={metaOpen} onOpenChange={setMetaOpen} uid={f.uid} ano={f.ano}
        mesId={mesAtivo} metaAtual={mesAtivo ? f.metas[mesAtivo] : undefined}
        metasCategorias={f.metasCategorias}
        onChanged={f.reload}
        onSaved={(mes, valor) => {
          f.setMetas((prev) => {
            const next = { ...prev };
            if (valor == null) delete next[mes]; else next[mes] = valor;
            return next;
          });
        }}
      />
      <GoalModal
        open={goalOpen} onOpenChange={setGoalOpen} uid={f.uid} ano={f.ano}
        editing={goalEditing} saldoAtual={saldoAtual} onSaved={f.reload}
      />
      <AjusteSaldoModal
        open={ajusteOpen} onOpenChange={setAjusteOpen} uid={f.uid} ano={f.ano}
        mesId={mesCorrente} saldoCalculado={saldoAtual} ajustes={f.ajustes} onSaved={f.reload}
      />
    </div>
  );
}
