import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  CATS, MESES_IDS, MESES_NOMES, type MesId, type MetaCategoria,
} from '@/lib/finance/constants';
import {
  deleteMetaCategoria, deleteMetaMensal, upsertMetaCategoria, upsertMetaMensal,
} from '@/lib/finance/data';
import { CAT_LUCIDE, CAT_VARS } from '@/lib/finance/theme';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  uid: string;
  ano: number;
  mesId: MesId | null;
  metaAtual?: number;
  metasCategorias: MetaCategoria[];
  onSaved: (mes: MesId, valor: number | null) => void;
  onChanged: () => void;
}

export function MetaMensalModal({
  open, onOpenChange, uid, ano, mesId, metaAtual, metasCategorias, onSaved, onChanged,
}: Props) {
  const [valor, setValor] = useState('');
  const [limites, setLimites] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValor(metaAtual != null ? String(metaAtual) : '');
    const l: Record<string, string> = {};
    CATS.forEach((c) => {
      const m = metasCategorias.find((x) => x.mes === mesId && x.categoria === c);
      l[c] = m ? String(m.valorLimite) : '';
    });
    setLimites(l);
  }, [open, metaAtual, mesId, metasCategorias]);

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

      for (const cat of CATS) {
        const bruto = (limites[cat] ?? '').replace(',', '.');
        const lim = parseFloat(bruto);
        const existente = metasCategorias.find((x) => x.mes === mesId && x.categoria === cat);
        if (!lim || lim <= 0) {
          if (existente) await deleteMetaCategoria(uid, ano, mesId, cat);
        } else if (!existente || existente.valorLimite !== lim) {
          await upsertMetaCategoria(uid, ano, mesId, cat, lim);
        }
      }

      onOpenChange(false);
      toast.success('Meta salva!');
      onChanged();
    } catch (e) {
      toast.error('Erro ao salvar meta: ' + (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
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

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Orçamento por categoria (opcional)
          </p>
          <div className="flex flex-col gap-2">
            {CATS.map((cat, i) => {
              const Icon = CAT_LUCIDE[i];
              return (
                <div key={cat} className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-sm">
                    <span className="grid size-6 shrink-0 place-items-center rounded-md"
                      style={{ background: `color-mix(in oklab, ${CAT_VARS[i]} 18%, transparent)`, color: CAT_VARS[i] }}>
                      <Icon className="size-3" />
                    </span>
                    <span className="truncate">{cat}</span>
                  </span>
                  <Input
                    type="number" step="0.01" min="0" placeholder="—"
                    value={limites[cat] ?? ''}
                    onChange={(e) => setLimites((p) => ({ ...p, [cat]: e.target.value }))}
                  />
                </div>
              );
            })}
          </div>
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
