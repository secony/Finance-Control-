import { useCallback, useEffect, useState } from 'react';
import { Landmark, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Reveal } from '@/components/ui/reveal';
import { EmptyState } from './empty-state';
import { PageShell } from './page-shell';
import { SectionCard } from './section-card';
import { StatIcon } from './category-icon';
import type { ContaBancaria } from '@/lib/finance/constants';
import { deleteConta, fetchContas, insertConta } from '@/lib/finance/data';
import { listarContasPluggy, sincronizarAgora } from '@/lib/finance/pluggy.functions';
import { cn } from '@/lib/utils';

interface Props {
  uid: string;
  onChanged: () => void;
}

interface ContaPluggy {
  id: string;
  name: string;
  type: string;
  subtype: string | null;
  number: string | null;
}

function formatarData(iso: string | null) {
  if (!iso) return 'Nunca sincronizada';
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

interface TxImportada {
  descricao: string;
  valor: number;
  tipo: 'gasto' | 'receita';
  data: string;
}

interface Resultado {
  erro?: string;
  importados: number;
  transacoes: TxImportada[];
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function ContasView({ uid, onChanged }: Props) {
  const [contas, setContas] = useState<ContaBancaria[]>([]);
  const [loading, setLoading] = useState(true);
  const [sincronizando, setSincronizando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [itemId, setItemId] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [instituicao, setInstituicao] = useState('');
  const [encontradas, setEncontradas] = useState<ContaPluggy[]>([]);
  const [toRemove, setToRemove] = useState<ContaBancaria | null>(null);

  const sync = useServerFn(sincronizarAgora);
  const listar = useServerFn(listarContasPluggy);

  const carregar = useCallback(async () => {
    try {
      setContas(await fetchContas(uid));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => { carregar(); }, [carregar]);

  async function sincronizar() {
    setSincronizando(true);
    try {
      const r = await sync({ data: undefined });
      setResultado({
        importados: r.importados,
        transacoes: (r.transacoes ?? []) as TxImportada[],
        ...(r.erros.length ? { erro: r.erros.join(' ') } : {}),
      });
      await carregar();
      onChanged();
    } catch (e) {
      setResultado({
        importados: 0,
        transacoes: [],
        erro: (e as Error).message || 'Erro ao sincronizar.',
      });
    } finally {
      setSincronizando(false);
    }
  }

  async function buscarContas() {
    setBuscando(true);
    try {
      const r = await listar({ data: { itemId: itemId.trim() } });
      setInstituicao(r.instituicao);
      setEncontradas(r.contas);
      if (!r.contas.length) toast.error('Nenhuma conta encontrada nesse item.');
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao consultar o Pluggy.');
    } finally {
      setBuscando(false);
    }
  }

  async function adicionar(c: ContaPluggy) {
    try {
      await insertConta(uid, {
        pluggyItemId: itemId.trim(),
        pluggyAccountId: c.id,
        instituicao,
        tipoConta: c.subtype || c.type || null,
      });
      toast.success('Conta conectada!');
      setAddOpen(false);
      setItemId('');
      setEncontradas([]);
      await carregar();
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao adicionar conta.');
    }
  }

  async function confirmarRemocao() {
    if (!toRemove) return;
    try {
      await deleteConta(toRemove.id);
      await carregar();
      toast.success('Conta desconectada.');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setToRemove(null);
    }
  }

  return (
    <PageShell
      title="Contas conectadas"
      description="Importação automática de transações via Open Finance (uma vez por dia)."
      actions={
        <>
          <Button variant="outline" size="sm" onClick={sincronizar} disabled={sincronizando || !contas.length}>
            {sincronizando ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Sincronizar agora
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" /> Adicionar conta
          </Button>
        </>
      }
    >
      {loading ? (
        <p className="animate-pulse py-10 text-center text-sm text-muted-foreground motion-reduce:animate-none">Carregando contas…</p>
      ) : contas.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Nenhuma conta conectada"
          sub="Adicione uma conta do Open Finance para importar suas transações automaticamente."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {contas.map((c, i) => (
            <Reveal key={c.id} delay={i * 60}>
              <SectionCard>
                <div className="flex items-center gap-3">
                  <StatIcon icon={Landmark} color="var(--cat-2)" className="size-11" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-base font-semibold">{c.instituicao}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {c.tipoConta || 'Conta'} · Última sincronização: {formatarData(c.ultimaSincronizacao)}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Desconectar ${c.instituicao}`}
                    className="text-destructive hover:text-destructive" onClick={() => setToRemove(c)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </SectionCard>
            </Reveal>
          ))}
        </div>
      )}

      <AlertDialog open={!!toRemove} onOpenChange={(v) => !v && setToRemove(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desconectar conta?</AlertDialogTitle>
            <AlertDialogDescription>
              {toRemove ? `${toRemove.instituicao} deixa de ser sincronizada. Os lançamentos já importados continuam no app.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={confirmarRemocao}>
              Desconectar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Adicionar conta conectada</DialogTitle>
            <DialogDescription>
              Informe o ID do item conectado no Pluggy (MeuPluggy) para listar as contas disponíveis.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="itemId">Item ID</Label>
              <div className="flex gap-2">
                <Input id="itemId" value={itemId} onChange={(e) => setItemId(e.target.value)}
                  placeholder="ex: 1f2e3d4c-..." />
                <Button variant="outline" onClick={buscarContas} disabled={buscando || itemId.trim().length < 10}>
                  {buscando ? <Loader2 className="size-4 animate-spin" /> : 'Buscar'}
                </Button>
              </div>
            </div>
            {encontradas.length ? (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {encontradas.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {instituicao} · {c.subtype || c.type}{c.number ? ` · ${c.number}` : ''}
                      </p>
                    </div>
                    <Button size="sm" onClick={() => adicionar(c)}>Conectar</Button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAddOpen(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resultado} onOpenChange={(o) => !o && setResultado(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">
              {resultado?.erro ? 'Não foi possível sincronizar' : 'Sincronização concluída'}
            </DialogTitle>
            <DialogDescription>
              {resultado?.erro
                ? resultado.erro
                : resultado?.importados
                  ? `${resultado.importados} transação(ões) importada(s) do Open Finance.`
                  : 'Nenhuma transação nova — tudo em dia.'}
            </DialogDescription>
          </DialogHeader>

          {!!resultado?.transacoes.length && (() => {
            const entradas = resultado.transacoes.filter((t) => t.tipo === 'receita');
            const saidas = resultado.transacoes.filter((t) => t.tipo === 'gasto');
            const soma = (l: TxImportada[]) => l.reduce((a, t) => a + t.valor, 0);
            return (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-success/10 p-3">
                    <p className="text-xs text-muted-foreground">Entradas ({entradas.length})</p>
                    <p className="num text-lg font-bold text-success">{brl(soma(entradas))}</p>
                  </div>
                  <div className="rounded-xl bg-destructive/10 p-3">
                    <p className="text-xs text-muted-foreground">Saídas ({saidas.length})</p>
                    <p className="num text-lg font-bold text-destructive">{brl(soma(saidas))}</p>
                  </div>
                </div>
                <ul className="flex max-h-64 flex-col overflow-y-auto">
                  {resultado.transacoes.map((t, i) => (
                    <li key={i} className="flex items-center gap-3 border-t border-border py-2 first:border-t-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{t.descricao}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(t.data).toLocaleDateString('pt-BR')} · {t.tipo === 'gasto' ? 'Saída' : 'Entrada'}
                        </p>
                      </div>
                      <span className={cn('num text-sm font-semibold', t.tipo === 'gasto' ? 'text-destructive' : 'text-success')}>
                        {t.tipo === 'gasto' ? '−' : '+'}{brl(t.valor)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}

          <DialogFooter>
            <Button onClick={() => setResultado(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}
