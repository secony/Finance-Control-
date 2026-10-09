import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ReportsView } from '@/components/finance/reports-view';
import { useFinanceCtx } from '@/components/finance/finance-context';
import type { MesId } from '@/lib/finance/constants';
import { pageHead } from '@/lib/finance/page-head';

export const Route = createFileRoute('/_app/relatorios')({
  head: () => pageHead('Relatórios — Controle Financeiro', 'Relatórios mensais e anuais em PDF e CSV.'),
  component: RelatoriosPage,
});

function RelatoriosPage() {
  const { f, mesCorrente, openAjuste } = useFinanceCtx();
  const [mes, setMes] = useState<MesId>(mesCorrente);
  return (
    <ReportsView
      ano={f.ano} data={f.data} metas={f.metas} metasNomeadas={f.metasNomeadas}
      ajustes={f.ajustes} saldoInicial={f.saldoInicial}
      mesSelecionado={mes} onMesChange={setMes}
      onConferirSaldo={openAjuste}
    />
  );
}
