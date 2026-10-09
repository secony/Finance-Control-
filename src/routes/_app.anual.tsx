import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { AnnualView } from '@/components/finance/annual-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import { MESES_IDS } from '@/lib/finance/constants';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/anual')({
  head: () => pageHead('Resumo Anual — Controle Financeiro', 'Entradas, saídas e saldo do ano, mês a mês.'),
  component: AnualPage,
});

function AnualPage() {
  const { f } = useFinanceCtx();
  const navigate = useNavigate();
  return (
    <AnnualView
      data={f.data} metas={f.metas} saldoInicial={f.saldoInicial} ajustes={f.ajustes} ano={f.ano}
      onGoToMes={(m) => navigate({ to: '/mes/$mes', params: { mes: String(MESES_IDS.indexOf(m) + 1) }, search: (p) => ({ ano: p.ano }) })}
    />
  );
}
