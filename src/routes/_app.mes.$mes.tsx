import { createFileRoute, redirect } from '@tanstack/react-router';
import { MonthView } from '@/components/finance/month-view';
import { mesFromParam, useFinanceCtx } from '@/components/finance/finance-context';
import { MESES_NOMES } from '@/lib/finance/constants';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/mes/$mes')({
  validateSearch: (s: Record<string, unknown>): { categoria?: string; tipo?: 'rendimento' } => ({
    categoria: typeof s.categoria === 'string' && s.categoria ? s.categoria : undefined,
    tipo: s.tipo === 'rendimento' ? 'rendimento' : undefined,
  }),
  beforeLoad: ({ params, search }) => {
    if (!mesFromParam(params.mes)) {
      throw redirect({ to: '/mes/$mes', params: { mes: String(new Date().getMonth() + 1) }, search: { ano: search.ano }, replace: true });
    }
  },
  head: ({ params }) => {
    const n = Number(params.mes);
    const nome = MESES_NOMES[n - 1] ?? 'Mês';
    return pageHead(`${nome} — Controle Financeiro`, `Lançamentos, gastos por categoria e score de ${nome}.`);
  },
  component: MesPage,
});

function MesPage() {
  const { mes } = Route.useParams();
  const { f, openNovoLancamento, openEditarLancamento, openMeta } = useFinanceCtx();
  const mesId = mesFromParam(mes);
  if (!mesId) return null;
  return (
    <MonthView
      uid={f.uid} mesId={mesId} ano={f.ano} data={f.data} metas={f.metas}
      metasNomeadas={f.metasNomeadas} metasCategorias={f.metasCategorias}
      recorrentes={f.recorrentes} ajustes={f.ajustes} saldoInicial={f.saldoInicial}
      onNovoLancamento={openNovoLancamento}
      onEditarLancamento={openEditarLancamento}
      onEditarMeta={openMeta}
      onChanged={f.reload}
    />
  );
}
