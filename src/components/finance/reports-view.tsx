import { Download, FileText, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from '@/components/ui/reveal';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type MesId, type MetaNomeada,
} from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { exportarCSV, exportarCSVAnual, exportarPDF, exportarPDFAnual } from '@/lib/finance/export';
import { PageShell } from './page-shell';
import { SectionCard } from './section-card';
import { StatIcon } from './category-icon';
import { cn } from '@/lib/utils';

interface Props {
  ano: number;
  data: AnoData;
  metas: Record<string, number>;
  metasNomeadas: MetaNomeada[];
  ajustes: AjusteSaldo[];
  saldoInicial: number;
  mesSelecionado: MesId;
  onMesChange: (m: MesId) => void;
  onConferirSaldo: () => void;
}

export function ReportsView({
  ano, data, metas, metasNomeadas, ajustes, saldoInicial,
  mesSelecionado, onMesChange, onConferirSaldo,
}: Props) {
  const mesNome = MESES_NOMES[MESES_IDS.indexOf(mesSelecionado)];

  return (
    <PageShell title="Relatórios" description={`Exportações de ${ano} num só lugar.`}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Reveal>
          <SectionCard title="Relatórios mensais" description="Escolha o mês e exporte os lançamentos ou o relatório completo.">
            <div className="flex flex-wrap items-center gap-2">
              <Select value={mesSelecionado} onValueChange={(v) => onMesChange(v as MesId)}>
                <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MESES_IDS.map((id, i) => <SelectItem key={id} value={id}>{MESES_NOMES[i]}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={() => exportarCSV(data, ano, mesSelecionado)}>
                <Download className="size-4" /> CSV de {mesNome}
              </Button>
              <Button variant="outline" size="sm"
                onClick={() => exportarPDF(data, metas, metasNomeadas, saldoInicial, ano, mesSelecionado, ajustes)}>
                <FileText className="size-4" /> PDF de {mesNome}
              </Button>
            </div>
          </SectionCard>
        </Reveal>

        <Reveal delay={60}>
          <SectionCard title="Relatórios anuais" description={`Visão consolidada de ${ano}: totais, evolução mensal, categorias e metas.`}>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => exportarCSVAnual(data, ano)}>
                <Download className="size-4" /> CSV do ano
              </Button>
              <Button variant="outline" size="sm"
                onClick={() => exportarPDFAnual(data, metas, metasNomeadas, saldoInicial, ano, ajustes)}>
                <FileText className="size-4" /> PDF anual
              </Button>
            </div>
          </SectionCard>
        </Reveal>
      </div>

      <Reveal delay={120}>
        <SectionCard
          title="Reconciliação de saldo"
          description="Compare o saldo calculado pelo app com o saldo real da sua conta."
          action={<Button variant="outline" size="sm" onClick={onConferirSaldo}><Scale className="size-4" /> Conferir saldo</Button>}
        >
          {ajustes.length ? (
            <ul className="divide-y divide-border">
              {ajustes.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-3 text-sm first:pt-0 last:pb-0">
                  <StatIcon icon={Scale} color={a.diferenca >= 0 ? 'var(--success)' : 'var(--destructive)'} className="size-8" />
                  <span className="w-24 shrink-0 font-medium">{MESES_NOMES[MESES_IDS.indexOf(a.mes)]}</span>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.motivo || 'Sem motivo informado'}</span>
                  <span className={cn('num shrink-0 font-semibold', a.diferenca >= 0 ? 'text-success' : 'text-destructive')}>
                    {a.diferenca >= 0 ? '+' : '−'}{fmtVal(Math.abs(a.diferenca))}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhum ajuste registrado ainda.</p>
          )}
        </SectionCard>
      </Reveal>
    </PageShell>
  );
}
