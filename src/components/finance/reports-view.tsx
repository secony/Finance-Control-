import { Download, FileText, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Reveal } from '@/components/ui/reveal';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type MesId, type MetaNomeada,
} from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { exportarCSV, exportarCSVAnual, exportarPDF, exportarPDFAnual } from '@/lib/finance/export';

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
    <div className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300">
      <header>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Relatórios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Exportações de {ano} centralizadas num só lugar.
        </p>
      </header>

      <Reveal>
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relatórios mensais</p>
            <p className="text-sm text-muted-foreground">Escolha o mês e exporte os lançamentos ou o relatório completo.</p>
          </div>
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
              onClick={() => exportarPDF(data, metas, metasNomeadas, saldoInicial, ano, mesSelecionado)}>
              <FileText className="size-4" /> PDF de {mesNome}
            </Button>
          </div>
        </Card>
      </Reveal>

      <Reveal delay={60}>
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relatórios anuais</p>
            <p className="text-sm text-muted-foreground">Visão consolidada de {ano}: totais, evolução mensal, categorias e metas.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => exportarCSVAnual(data, ano)}>
              <Download className="size-4" /> CSV do ano
            </Button>
            <Button variant="outline" size="sm"
              onClick={() => exportarPDFAnual(data, metas, metasNomeadas, saldoInicial, ano, ajustes)}>
              <FileText className="size-4" /> PDF anual
            </Button>
          </div>
        </Card>
      </Reveal>

      <Reveal delay={120}>
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reconciliação de saldo</p>
            <p className="text-sm text-muted-foreground">
              Compare o saldo calculado pelo app com o saldo real da sua conta.
            </p>
          </div>
          <Button variant="outline" size="sm" className="self-start" onClick={onConferirSaldo}>
            <Scale className="size-4" /> Conferir saldo
          </Button>
          {ajustes.length ? (
            <div className="flex flex-col gap-1.5">
              {ajustes.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border border-border px-3 py-2 text-xs">
                  <span className="w-20 shrink-0 font-medium">{MESES_NOMES[MESES_IDS.indexOf(a.mes)]}</span>
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{a.motivo || 'Sem motivo informado'}</span>
                  <span className={a.diferenca >= 0 ? 'num text-success' : 'num text-destructive'}>
                    {a.diferenca >= 0 ? '+' : '−'}{fmtVal(Math.abs(a.diferenca))}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Nenhum ajuste registrado ainda.</p>
          )}
        </Card>
      </Reveal>
    </div>
  );
}
