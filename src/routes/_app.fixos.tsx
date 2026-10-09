import { createFileRoute } from '@tanstack/react-router';
import { RecorrentesView } from '@/components/finance/recorrentes-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/fixos')({
  head: () => pageHead('Fixos — Controle Financeiro', 'Gastos e receitas fixos que se repetem todo mês.'),
  component: FixosPage,
});

function FixosPage() {
  const { f, openNovoLancamento } = useFinanceCtx();
  return <RecorrentesView recorrentes={f.recorrentes} onNovo={openNovoLancamento} onChanged={f.reload} />;
}
