import { createFileRoute } from '@tanstack/react-router';
import { GoalsView } from '@/components/finance/goals-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/metas')({
  head: () => pageHead('Metas & Objetivos — Controle Financeiro', 'Acompanhe suas metas de economia e objetivos.'),
  component: MetasPage,
});

function MetasPage() {
  const { f, openGoal } = useFinanceCtx();
  return (
    <GoalsView
      ano={f.ano} data={f.data} saldoInicial={f.saldoInicial} ajustes={f.ajustes}
      metasNomeadas={f.metasNomeadas}
      onNova={() => openGoal(null)}
      onEditar={(m) => openGoal(m)}
      onChanged={f.reload}
    />
  );
}
