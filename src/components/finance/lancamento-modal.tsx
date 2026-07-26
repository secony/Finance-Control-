import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { CATS, MESES_IDS, MESES_NOMES, type MesId, type Tipo, type Lancamento } from '@/lib/finance/constants';
import { insertLancamento, updateLancamento } from '@/lib/finance/data';

export interface LancamentoEditing {
  mesId: MesId;
  tipo: 'gastos' | 'receitas' | 'rendimentos';
  item: Lancamento;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  uid: string;
  ano: number;
  mesId: MesId | null;
  editing: LancamentoEditing | null;
  onSaved: () => void;
}

const tipoFromPlural = { gastos: 'gasto', receitas: 'receita', rendimentos: 'rendimento' } as const;

export function LancamentoModal({ open, onOpenChange, uid, ano, mesId, editing, onSaved }: Props) {
  const [tab, setTab] = useState<Tipo>('gasto');
  const [categoria, setCategoria] = useState(CATS[0]);
  const [semana, setSemana] = useState('1');
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const { item, tipo } = editing;
      setTab(tipoFromPlural[tipo]);
      setCategoria(item.categoria || CATS[0]);
      setSemana(String(item.semana || 1));
      setValor(String(item.valor ?? ''));
      setDescricao(item.descricao || '');
    } else {
      setTab('gasto');
      setCategoria(CATS[0]);
      setSemana('1');
      setValor('');
      setDescricao('');
    }
  }, [open, editing]);

  const mes = editing?.mesId ?? mesId;
  const subtitulo = mes ? `${MESES_NOMES[MESES_IDS.indexOf(mes)]} ${ano}` : '';

  async function salvar() {
    const v = parseFloat(valor.replace(',', '.'));
    if (!v || v <= 0) { toast.error('Valor inválido.'); return; }
    setBusy(true);
    try {
      const payload =
        tab === 'gasto'
          ? { valor: v, categoria, semana: parseInt(semana, 10), descricao: descricao || '' }
          : tab === 'receita'
            ? { valor: v, categoria: null, semana: parseInt(semana, 10), descricao: descricao || 'Receita' }
            : { valor: v, categoria: null, semana: null, descricao: descricao || 'Rendimento' };

      if (editing) {
        await updateLancamento(editing.item.id, payload);
        toast.success('Lançamento atualizado!');
      } else {
        await insertLancamento(uid, ano, mes as MesId, tab, payload);
        toast.success('Lançamento salvo!');
      }
      onOpenChange(false);
      onSaved();
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao salvar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">
            {editing ? 'Editar lançamento' : 'Novo lançamento'}
          </DialogTitle>
          <DialogDescription>{subtitulo}</DialogDescription>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => !editing && setTab(v as Tipo)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="gasto" disabled={!!editing && tab !== 'gasto'}>Gasto</TabsTrigger>
            <TabsTrigger value="receita" disabled={!!editing && tab !== 'receita'}>Receita</TabsTrigger>
            <TabsTrigger value="rendimento" disabled={!!editing && tab !== 'rendimento'}>Rendimento</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-4 pt-1">
          {tab === 'gasto' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label>Categoria</Label>
                <Select value={categoria} onValueChange={setCategoria}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label>Semana</Label>
                <Select value={semana} onValueChange={setSemana}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((w) => <SelectItem key={w} value={String(w)}>Semana {w}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : null}

          {tab === 'receita' ? (
            <div className="flex flex-col gap-1.5">
              <Label>Semana</Label>
              <Select value={semana} onValueChange={setSemana}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4].map((w) => <SelectItem key={w} value={String(w)}>Semana {w}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fValor">Valor (R$)</Label>
            <Input
              id="fValor" type="number" step="0.01" min="0" placeholder="0,00" autoFocus
              value={valor} onChange={(e) => setValor(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') salvar(); }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="fDesc">
              {tab === 'gasto' ? 'Descrição (opcional)' : 'Descrição'}
            </Label>
            <Input
              id="fDesc" type="text"
              placeholder={tab === 'gasto' ? 'Ex: Mercado, iFood…' : tab === 'receita' ? 'Ex: Salário, Freela…' : 'Ex: Juros da Caixa…'}
              value={descricao} onChange={(e) => setDescricao(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') salvar(); }}
            />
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
