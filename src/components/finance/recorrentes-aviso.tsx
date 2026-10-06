import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  const rodando = useRef(false);
  const pendentes = recorrentesPendentes(recorrentes, data, mesId);
  if (pendentes.length === 0) return null;

  const total = pendentes.reduce((a, r) => a + (r.tipo === 'gasto' ? r.valor : 0), 0);

  async function lancarTodos() {
    if (rodando.current) return;
    rodando.current = true;
    setBusy(true);
    try {
      await lancarRecorrentes(uid, ano, mesId, pendentes);
      toast.success('Lançamentos fixos adicionados!');
      onChanged();
    } catch (e) {
      toast.error('Erro ao lançar: ' + (e as Error).message);
    } finally {
      setBusy(false);
      rodando.current = false;
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 border-l-2 border-warning bg-surface/35 px-4 py-3">
      <p className="min-w-0 flex-1 text-sm leading-relaxed">
        <strong className="font-semibold">{pendentes.length} {pendentes.length === 1 ? 'lançamento fixo pendente' : 'lançamentos fixos pendentes'}</strong>
        <span className="text-muted-foreground">
          {total > 0 ? <> · <span className="num">{fmtVal(total)}</span> em saídas previstas para este mês.</> : ' para este mês.'}
        </span>
      </p>
      <Button variant="secondary" size="sm" onClick={lancarTodos} disabled={busy} className="shrink-0">
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        Lançar todos
      </Button>
    </div>
  );
}
