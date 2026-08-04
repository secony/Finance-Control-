import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type MesId,
} from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { deleteAjusteSaldo, insertAjusteSaldo } from '@/lib/finance/data';
import { cn } from '@/lib/utils';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  uid: string;
  ano: number;
  mesId: MesId;
  saldoCalculado: number;
  ajustes: AjusteSaldo[];
  onSaved: () => void;
}

export function AjusteSaldoModal({
  open, onOpenChange, uid, ano, mesId, saldoCalculado, ajustes, onSaved,
}: Props) {
  const [valor, setValor] = useState('');
  const [motivo, setMotivo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) { setValor(''); setMotivo(''); }
  }, [open]);

  const informado = parseFloat(valor.replace(',', '.'));
  const temValor = !Number.isNaN(informado) && valor.trim() !== '';
  const diferenca = temValor ? informado - saldoCalculado : 0;

  async function salvar() {
    if (!temValor) { toast.error('Informe o saldo real da sua conta.'); return; }
    setBusy(true);
    try {
      await insertAjusteSaldo(uid, ano, mesId, {
        valorInformado: informado,
        valorCalculado: saldoCalculado,
        diferenca,
        motivo: motivo.trim() || null,
      });
      toast.success('Saldo reconciliado!');
      onOpenChange(false);
      onSaved();
    } catch (e) {
      toast.error('Erro ao salvar ajuste: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function excluir(id: string) {
    try {
      await deleteAjusteSaldo(id);
      toast.success('Ajuste removido.');
      onSaved();
    } catch (e) {
      toast.error('Erro ao remover: ' + (e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Conferir saldo</DialogTitle>
          <DialogDescription>
            {MESES_NOMES[MESES_IDS.indexOf(mesId)]} {ano} · o ajuste passa a valer a partir deste mês.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Saldo calculado pelo app</span>
            <span className="num font-semibold">{fmtVal(saldoCalculado)}</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fSaldoReal">Saldo real na sua conta hoje (R$)</Label>
            <Input id="fSaldoReal" type="number" step="0.01" placeholder="0,00" autoFocus
              value={valor} onChange={(e) => setValor(e.target.value)} />
          </div>

          {temValor ? (
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm">
              <span className="text-muted-foreground">Diferença</span>
              <span className={cn('num font-semibold',
                Math.abs(diferenca) < 0.005 ? '' : diferenca > 0 ? 'text-success' : 'text-destructive')}>
                {diferenca >= 0 ? '+' : '−'}{fmtVal(Math.abs(diferenca))}
              </span>
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fMotivo">Motivo (opcional)</Label>
            <Textarea id="fMotivo" rows={2} placeholder="Ex: dinheiro em espécie, gasto esquecido…"
              value={motivo} onChange={(e) => setMotivo(e.target.value)} />
          </div>

          {ajustes.length ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Histórico de ajustes ({ajustes.length})
              </p>
              <div className="flex flex-col gap-1.5">
                {ajustes.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {MESES_NOMES[MESES_IDS.indexOf(a.mes)]} · informado{' '}
                        <span className="num">{fmtVal(a.valorInformado)}</span> vs calculado{' '}
                        <span className="num">{fmtVal(a.valorCalculado)}</span>
                      </p>
                      {a.motivo ? <p className="truncate text-muted-foreground">{a.motivo}</p> : null}
                    </div>
                    <span className={cn('num shrink-0 font-semibold',
                      a.diferenca >= 0 ? 'text-success' : 'text-destructive')}>
                      {a.diferenca >= 0 ? '+' : '−'}{fmtVal(Math.abs(a.diferenca))}
                    </span>
                    <Button variant="ghost" size="icon" aria-label="Remover ajuste"
                      className="size-7 shrink-0 text-destructive hover:text-destructive"
                      onClick={() => excluir(a.id)}>
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            Registrar ajuste
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
