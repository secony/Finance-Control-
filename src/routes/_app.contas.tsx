import { createFileRoute } from '@tanstack/react-router';
import { ContasView } from '@/components/finance/contas-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/contas')({
  head: () => pageHead('Contas conectadas — Controle Financeiro', 'Contas bancárias conectadas via Open Finance.'),
  component: ContasPage,
});

function ContasPage() {
  const { f } = useFinanceCtx();
  return <ContasView uid={f.uid} onChanged={f.reload} />;
}
