import { useState } from 'react';
import { toast } from 'sonner';
import { CalendarSync, Pause, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { EmptyState } from './empty-state';
import { Reveal } from '@/components/ui/reveal';
import type { Recorrente } from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { deleteRecorrente, updateRecorrente } from '@/lib/finance/data';
import { catColor, catIcon } from '@/lib/finance/theme';
import { cn } from '@/lib/utils';

interface Props {
  recorrentes: Recorrente[];
  onNovo: () => void;
  onChanged: () => void;
}

const rotuloTipo = { gasto: 'Gasto', receita: 'Receita', rendimento: 'Rendimento' } as const;

export function RecorrentesView({ recorrentes, onNovo, onChanged }: Props) {
  const [editando, setEditando] = useState<Recorrente | null>(null);
  const [valor, setValor] = useState('');
  const [descricao, setDescricao] = useState('');
  const [toDelete, setToDelete] = useState<Recorrente | null>(null);

  function abrirEdicao(r: Recorrente) {
    setEditando(r);
    setValor(String(r.valor));
    setDescricao(r.descricao);
  }

  async function salvarEdicao() {
    if (!editando) return;
    const v = parseFloat(valor.replace(',', '.'));
    if (!v || v <= 0) { toast.error('Valor inválido.'); return; }
    try {
      await updateRecorrente(editando.id, { valor: v, descricao });
      toast.success('Recorrência atualizada!');
      setEditando(null);
      onChanged();
    } catch (e) {
      toast.error('Erro ao salvar: ' + (e as Error).message);
    }
  }

  async function alternarAtivo(r: Recorrente) {
    try {
      await updateRecorrente(r.id, { ativo: !r.ativo });
      toast.success(r.ativo ? 'Recorrência pausada.' : 'Recorrência reativada.');
      onChanged();
    } catch (e) {
      toast.error('Erro: ' + (e as Error).message);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteRecorrente(toDelete.id);
      toast.success('Recorrência excluída.');
      onChanged();
    } catch (e) {
      toast.error('Erro ao excluir: ' + (e as Error).message);
    } finally {
      setToDelete(null);
    }
  }

  const ativos = recorrentes.filter((r) => r.ativo);
  const pausados = recorrentes.filter((r) => !r.ativo);

  function lista(itens: Recorrente[]) {
    return (
      <div className="flex flex-col gap-2">
        {itens.map((r) => {
          const isGasto = r.tipo === 'gasto';
          const Icon = isGasto ? catIcon(r.categoria) : CalendarSync;
          const color = isGasto ? catColor(r.categoria) : 'var(--success)';
          return (
            <Card key={r.id} className={cn('flex items-center gap-3 p-3', !r.ativo && 'opacity-60')}>
              <span className="grid size-9 shrink-0 place-items-center rounded-xl"
                style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.descricao || r.categoria || rotuloTipo[r.tipo]}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {rotuloTipo[r.tipo]}{isGasto && r.categoria ? ` · ${r.categoria}` : ''}
                  {r.semana ? ` · Semana ${r.semana}` : ''}
                </p>
              </div>
              {!r.ativo ? <Badge variant="secondary" className="shrink-0">Pausado</Badge> : null}
              <span className={cn('num shrink-0 text-sm font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                {isGasto ? '−' : '+'}{fmtVal(r.valor)}
              </span>
              <div className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon" aria-label="Editar recorrência" onClick={() => abrirEdicao(r)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={r.ativo ? 'Pausar' : 'Reativar'} onClick={() => alternarAtivo(r)}>
                  {r.ativo ? <Pause className="size-4" /> : <Play className="size-4" />}
                </Button>
                <Button variant="ghost" size="icon" aria-label="Excluir recorrência"
                  className="text-destructive hover:text-destructive" onClick={() => setToDelete(r)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold tracking-tight sm:text-3xl">Fixos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Lançamentos que se repetem todo mês. Nada é lançado sem você confirmar.
          </p>
        </div>
        <Button onClick={onNovo} className="shrink-0">
          <Plus className="size-4" /> Novo lançamento
        </Button>
      </header>

      {recorrentes.length === 0 ? (
        <EmptyState
          icon={CalendarSync}
          title="Nenhum lançamento fixo"
          sub="Ao criar um lançamento, marque “Repetir todo mês” para ele aparecer aqui."
        />
      ) : (
        <>
          <Reveal>
            <section className="flex flex-col gap-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Ativos ({ativos.length})
              </p>
              {ativos.length ? lista(ativos) : (
                <p className="text-sm text-muted-foreground">Nenhuma recorrência ativa.</p>
              )}
            </section>
          </Reveal>
          {pausados.length ? (
            <Reveal>
              <section className="flex flex-col gap-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Pausados ({pausados.length})
                </p>
                {lista(pausados)}
              </section>
            </Reveal>
          ) : null}
        </>
      )}

      <Dialog open={!!editando} onOpenChange={(v) => !v && setEditando(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display">Editar recorrência</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="recValor">Valor (R$)</Label>
              <Input id="recValor" type="number" step="0.01" min="0" value={valor}
                onChange={(e) => setValor(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="recDesc">Descrição</Label>
              <Input id="recDesc" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditando(null)}>Cancelar</Button>
            <Button onClick={salvarEdicao}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir recorrência?</AlertDialogTitle>
            <AlertDialogDescription>
              Os lançamentos já criados a partir dela continuam existindo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
