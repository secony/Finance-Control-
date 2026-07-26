import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MESES_IDS, MESES_NOMES, type MesId } from '@/lib/finance/constants';
import { deleteMetaMensal, upsertMetaMensal } from '@/lib/finance/data';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  uid: string;
  ano: number;
  mesId: MesId | null;
  metaAtual?: number;
  onSaved: (mes: MesId, valor: number | null) => void;
}

export function MetaMensalModal({ open, onOpenChange, uid, ano, mesId, metaAtual, onSaved }: Props) {
  const [valor, setValor] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setValor(metaAtual != null ? String(metaAtual) : '');
  }, [open, metaAtual]);

  async function salvar() {
    if (!mesId) return;
    setBusy(true);
    try {
      const v = parseFloat(valor.replace(',', '.'));
      if (!v || v <= 0) {
        await deleteMetaMensal(uid, ano, mesId);
        onSaved(mesId, null);
      } else {
        await upsertMetaMensal(uid, ano, mesId, v);
        onSaved(mesId, v);
      }
      onOpenChange(false);
      toast.success('Meta salva!');
    } catch (e) {
      toast.error('Erro ao salvar meta: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">Meta de Economia</DialogTitle>
          <DialogDescription>
            {mesId ? `${MESES_NOMES[MESES_IDS.indexOf(mesId)]} ${ano}` : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fMetaValor">Meta para este mês (R$)</Label>
          <Input
            id="fMetaValor" type="number" step="0.01" min="0" placeholder="500,00" autoFocus
            value={valor} onChange={(e) => setValor(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') salvar(); }}
          />
          <p className="text-xs text-muted-foreground">
            Deixe em branco para usar o padrão de R$500,00
          </p>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            Salvar meta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
