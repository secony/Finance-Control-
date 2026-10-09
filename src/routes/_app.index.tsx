import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { DashboardView } from '@/components/finance/dashboard-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import { MESES_IDS } from '@/lib/finance/constants';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/')({
  head: () => pageHead('Controle Financeiro — Gastos, Metas e Projeções', 'Controle financeiro pessoal: gastos, receitas, metas e projeções mês a mês.'),
  component: InicioPage,
});

function InicioPage() {
  const { f, openNovoLancamento, openAjuste } = useFinanceCtx();
  const navigate = useNavigate();
  return (
    <DashboardView
      uid={f.uid} ano={f.ano} data={f.data} metas={f.metas}
      metasNomeadas={f.metasNomeadas} metasCategorias={f.metasCategorias}
      recorrentes={f.recorrentes} ajustes={f.ajustes} saldoInicial={f.saldoInicial}
      onNovoLancamento={openNovoLancamento}
      onVerMes={(m) => navigate({ to: '/mes/$mes', params: { mes: String(MESES_IDS.indexOf(m) + 1) }, search: (p) => ({ ano: p.ano }) })}
      onConferirSaldo={openAjuste}
      onChanged={f.reload}
    />
  );
}
