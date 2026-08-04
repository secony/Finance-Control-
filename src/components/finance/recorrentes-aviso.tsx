import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarSync, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { AnoData, MesId, Recorrente } from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { lancarRecorrentes, recorrentesPendentes } from '@/lib/finance/data';

interface Props {
  uid: string;
  ano: number;
  mesId: MesId;
  data: AnoData;
  recorrentes: Recorrente[];
  onChanged: () => void;
}

export function RecorrentesAviso({ uid, ano, mesId, data, recorrentes, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const pendentes = recorrentesPendentes(recorrentes, data, mesId);
  if (pendentes.length === 0) return null;

  const total = pendentes.reduce((a, r) => a + (r.tipo === 'gasto' ? r.valor : 0), 0);

  async function lancarTodos() {
    setBusy(true);
    try {
      await lancarRecorrentes(uid, ano, mesId, pendentes);
      toast.success('Lançamentos fixos adicionados!');
      onChanged();
    } catch (e) {
      toast.error('Erro ao lançar: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="flex flex-wrap items-center gap-3 border-warning/40 bg-warning/5 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning">
        <CalendarSync className="size-4" />
      </span>
      <p className="min-w-0 flex-1 text-sm">
        Você tem <strong>{pendentes.length}</strong> {pendentes.length === 1 ? 'lançamento fixo' : 'lançamentos fixos'} ainda não
        {pendentes.length === 1 ? ' lançado' : ' lançados'} neste mês
        {total > 0 ? <> · <span className="num">{fmtVal(total)}</span> em gastos</> : null}.
      </p>
      <Button size="sm" onClick={lancarTodos} disabled={busy} className="shrink-0">
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        Lançar todos
      </Button>
    </Card>
  );
}
