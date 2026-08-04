import { useState } from 'react';
import { CalendarClock, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import { Reveal } from '@/components/ui/reveal';
import { MESES_IDS, type AjusteSaldo, type AnoData, type MesId, type MetaNomeada } from '@/lib/finance/constants';
import { calcularPrevisoes, calcularProgressoMeta, computeMes, computeSaldos, fmtVal, formatMesAno } from '@/lib/finance/logic';
import { deleteGoal } from '@/lib/finance/data';
import { cn } from '@/lib/utils';

interface Props {
  ano: number;
  data: AnoData;
  saldoInicial: number;
  ajustes: AjusteSaldo[];
  metasNomeadas: MetaNomeada[];
  onNova: () => void;
  onEditar: (m: MetaNomeada) => void;
  onChanged: () => void;
}

export function GoalsView({ ano, data, saldoInicial, ajustes, metasNomeadas, onNova, onEditar, onChanged }: Props) {
  const [toDelete, setToDelete] = useState<MetaNomeada | null>(null);

  const ultimoComDados = [...MESES_IDS].reverse().find((id) => {
    const c = computeMes(data, id); return c.totalEntradas > 0 || c.totalGastos > 0;
  }) as MesId | undefined;
  const { mediaEconomia } = calcularPrevisoes(data, saldoInicial, ultimoComDados ?? MESES_IDS[0]);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAtual = saldos[MESES_IDS[new Date().getMonth()]];

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteGoal(toDelete.id);
      toast.success('Meta excluída.');
      onChanged();
    } catch (e) {
      toast.error('Erro ao excluir: ' + (e as Error).message);
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate font-display text-2xl font-bold tracking-tight sm:text-3xl">Metas &amp; Objetivos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {ano} · média de economia <span className="num">{fmtVal(mediaEconomia)}</span>/mês
          </p>
        </div>
        <Button onClick={onNova} className="shrink-0">
          <Plus className="size-4" /> Nova meta
        </Button>
      </header>

      {metasNomeadas.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Nenhuma meta cadastrada"
          sub="Crie objetivos como uma viagem ou um carro e acompanhe quanto falta com base na sua economia mensal."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {metasNomeadas.map((m, i) => {
            const valorAtual = m.usaSaldoAtual ? saldoAtual : m.valorAtual;
            const p = calcularProgressoMeta({ valorAlvo: m.valorAlvo, valorAtual }, mediaEconomia);
            const concluida = p.pct >= 100;
            return (
              <Reveal key={m.id} delay={(i % 3) * 60} className="min-w-0">
              <Card className="flex h-full flex-col gap-3 p-4 transition-colors hover:border-primary/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold">{m.nome}</p>
                    {m.prazoDesejado ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarClock className="size-3.5 shrink-0" /> {formatMesAno(m.prazoDesejado)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" aria-label="Editar meta" onClick={() => onEditar(m)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Excluir meta"
                      className="text-destructive hover:text-destructive" onClick={() => setToDelete(m)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className={cn('num text-xl font-bold', concluida ? 'text-success' : 'text-primary')}>
                    {fmtVal(valorAtual)}
                  </span>
                  <span className="num text-sm text-muted-foreground">de {fmtVal(m.valorAlvo)}</span>
                </div>

                <ProgressBar pct={p.pct} color={concluida ? 'var(--success)' : 'var(--primary)'} />

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={cn('rounded-full px-2 py-0.5 font-semibold',
                    concluida ? 'bg-success/15 text-success' : 'bg-primary/15 text-primary')}>
                    {p.pct.toFixed(0)}%
                  </span>
                  <span className="text-muted-foreground">
                    {concluida
                      ? 'Objetivo concluído!'
                      : p.mesesNecessarios != null
                        ? `Faltam ${fmtVal(p.falta)} · ~${p.mesesNecessarios} ${p.mesesNecessarios === 1 ? 'mês' : 'meses'}`
                        : `Faltam ${fmtVal(p.falta)}`}
                  </span>
                </div>
                {m.usaSaldoAtual ? (
                  <p className="text-[11px] text-muted-foreground">Atualiza sozinha com o seu saldo atual</p>
                ) : null}
              </Card>
              </Reveal>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir meta?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? `"${toDelete.nome}" será removida permanentemente.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmDelete}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
