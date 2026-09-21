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
import { Reveal } from '@/components/ui/reveal';
import { EmptyState } from './empty-state';
import type { ContaBancaria } from '@/lib/finance/constants';
import { deleteConta, fetchContas, insertConta } from '@/lib/finance/data';
import { listarContasPluggy, sincronizarAgora } from '@/lib/finance/pluggy.functions';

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

  async function remover(id: string) {
    try {
      await deleteConta(id);
      await carregar();
      toast.success('Conta desconectada.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">Contas conectadas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Importação automática de transações via Open Finance (uma vez por dia).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={sincronizar} disabled={sincronizando || !contas.length}>
            {sincronizando ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Sincronizar agora
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" /> Adicionar conta
          </Button>
        </div>
      </header>

      {loading ? (
        <p className="animate-pulse py-10 text-center text-sm text-muted-foreground">Carregando contas…</p>
      ) : contas.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Nenhuma conta conectada"
          sub="Adicione uma conta do Open Finance para importar suas transações automaticamente."
        />
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {contas.map((c, i) => (
            <Reveal key={c.id} delay={i * 60}>
              <div className="flex items-center gap-3 py-4">
                <span className="shrink-0 text-muted-foreground">
                  <Landmark className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-semibold">{c.instituicao}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.tipoConta || 'Conta'} · Última sincronização: {formatarData(c.ultimaSincronizacao)}
                  </p>
                </div>
                <Button variant="ghost" size="icon" aria-label="Desconectar conta"
                  className="text-destructive hover:text-destructive" onClick={() => remover(c.id)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Reveal>
          ))}
        </div>
      )}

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
            {encontradas.length ? <div className="divide-y divide-border border-y border-border">{encontradas.map((c) => (
              <div key={c.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {instituicao} · {c.subtype || c.type}{c.number ? ` · ${c.number}` : ''}
                  </p>
                </div>
                <Button size="sm" onClick={() => adicionar(c)}>Conectar</Button>
              </div>
            ))}</div> : null}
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
                <div className="grid grid-cols-2 divide-x divide-border border-y border-border py-3">
                  <div className="pr-3">
                    <p className="text-xs text-muted-foreground">Entradas ({entradas.length})</p>
                    <p className="font-display text-lg font-bold text-success">{brl(soma(entradas))}</p>
                  </div>
                  <div className="pl-3">
                    <p className="text-xs text-muted-foreground">Saídas ({saidas.length})</p>
                    <p className="font-display text-lg font-bold text-destructive">{brl(soma(saidas))}</p>
                  </div>
                </div>
                <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
                  {resultado.transacoes.map((t, i) => (
                    <div key={i} className="flex items-center gap-3 border-t border-border py-2 first:border-t-0">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{t.descricao}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(t.data).toLocaleDateString('pt-BR')} · {t.tipo === 'gasto' ? 'Saída' : 'Entrada'}
                        </p>
                      </div>
                      <span className={`font-display text-sm font-semibold ${t.tipo === 'gasto' ? 'text-destructive' : 'text-success'}`}>
                        {t.tipo === 'gasto' ? '-' : '+'}{brl(t.valor)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <DialogFooter>
            <Button onClick={() => setResultado(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
