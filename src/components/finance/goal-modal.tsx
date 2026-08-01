import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { MetaNomeada } from '@/lib/finance/constants';
import { insertGoal, updateGoal } from '@/lib/finance/data';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  uid: string;
  ano: number;
  editing: MetaNomeada | null;
  saldoAtual: number;
  onSaved: () => void;
}

export function GoalModal({ open, onOpenChange, uid, ano, editing, saldoAtual, onSaved }: Props) {
  const [nome, setNome] = useState('');
  const [alvo, setAlvo] = useState('');
  const [atual, setAtual] = useState('');
  const [prazo, setPrazo] = useState('');
  const [usaSaldo, setUsaSaldo] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(editing?.nome || '');
    setAlvo(editing ? String(editing.valorAlvo || '') : '');
    setAtual(editing ? String(editing.valorAtual || '') : '');
    setPrazo(editing?.prazoDesejado ? editing.prazoDesejado.substring(0, 7) : '');
    setUsaSaldo(!!editing?.usaSaldoAtual);
  }, [open, editing]);

  async function salvar() {
    const valorAlvo = parseFloat(alvo.replace(',', '.'));
    const valorAtual = usaSaldo ? saldoAtual : (parseFloat(atual.replace(',', '.')) || 0);
    if (!nome.trim()) { toast.error('Informe o nome da meta.'); return; }
    if (!valorAlvo || valorAlvo <= 0) { toast.error('Informe um valor alvo válido.'); return; }
    setBusy(true);
    try {
      const payload = {
        nome: nome.trim(), valorAlvo, valorAtual,
        prazoDesejado: prazo ? `${prazo}-01` : null,
        usaSaldoAtual: usaSaldo,
      };
      if (editing) { await updateGoal(editing.id, payload); toast.success('Meta atualizada!'); }
      else { await insertGoal(uid, ano, payload); toast.success('Meta criada!'); }
      onOpenChange(false);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao salvar meta.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{editing ? 'Editar meta' : 'Nova meta'}</DialogTitle>
          <DialogDescription>
            Defina um objetivo e acompanhe o progresso automaticamente
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fGoalNome">Nome do objetivo</Label>
            <Input
              id="fGoalNome" autoFocus placeholder="Ex: Carro, Viagem, Notebook…"
              value={nome} onChange={(e) => setNome(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="fGoalAlvo">Valor alvo (R$)</Label>
              <Input id="fGoalAlvo" type="number" step="0.01" min="0" placeholder="0,00"
                value={alvo} onChange={(e) => setAlvo(e.target.value)} />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="fGoalAtual">Já guardado (R$)</Label>
              <Input id="fGoalAtual" type="number" step="0.01" min="0" placeholder="0,00"
                disabled={usaSaldo}
                value={usaSaldo ? String(saldoAtual.toFixed(2)) : atual}
                onChange={(e) => setAtual(e.target.value)} />
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
            <div className="min-w-0">
              <Label htmlFor="fGoalUsaSaldo" className="cursor-pointer">Usar meu saldo atual automaticamente</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {usaSaldo
                  ? 'Atualizado automaticamente com seu saldo atual'
                  : 'A meta acompanha sozinha o seu saldo acumulado'}
              </p>
            </div>
            <Switch id="fGoalUsaSaldo" checked={usaSaldo} onCheckedChange={setUsaSaldo} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fGoalPrazo">Prazo desejado (opcional)</Label>
            <Input id="fGoalPrazo" type="month" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {editing ? 'Salvar alterações' : 'Salvar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
