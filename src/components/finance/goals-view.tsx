import { useState } from 'react';
import { AlertTriangle, CalendarClock, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import { PageShell } from './page-shell';
import { StatIcon } from './category-icon';
import { Reveal } from '@/components/ui/reveal';
import { MESES_IDS, type AjusteSaldo, type AnoData, type MesId, type MetaNomeada } from '@/lib/finance/constants';
import { calcularPrevisoes, calcularProgressoMeta, computeMes, computeSaldos, fmtVal, formatMesAno, saldoReferencia } from '@/lib/finance/logic';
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

/** Meses entre hoje e o prazo (AAAA-MM-DD). Null sem prazo. */
function mesesAtePrazo(prazo: string | null): number | null {
  if (!prazo) return null;
  const [y, m] = prazo.split('-').map(Number);
  if (!y || !m) return null;
  const hoje = new Date();
  return Math.max(0, (y - hoje.getFullYear()) * 12 + (m - 1 - hoje.getMonth()));
}

const meses = (n: number) => `${n} ${n === 1 ? 'mês' : 'meses'}`;

export function GoalsView({ ano, data, saldoInicial, ajustes, metasNomeadas, onNova, onEditar, onChanged }: Props) {
  const [toDelete, setToDelete] = useState<MetaNomeada | null>(null);

  const ultimoComDados = [...MESES_IDS].reverse().find((id) => {
    const c = computeMes(data, id); return c.totalEntradas > 0 || c.totalGastos > 0;
  }) as MesId | undefined;
  const { mediaEconomia } = calcularPrevisoes(data, saldoInicial, ultimoComDados ?? MESES_IDS[0], ajustes);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAtual = saldoReferencia(saldos, saldoInicial, ano).valor;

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
    <PageShell
      title="Metas e objetivos"
      description={<>{ano} · média de economia <span className="num">{fmtVal(mediaEconomia)}</span>/mês</>}
      actions={<Button onClick={onNova}><Plus className="size-4" /> Nova meta</Button>}
    >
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
            const noPrazo = mesesAtePrazo(m.prazoDesejado);
            const emRisco = !concluida && noPrazo != null && p.mesesNecessarios != null && p.mesesNecessarios > noPrazo;
            return (
              <Reveal key={m.id} delay={(i % 3) * 60} className="min-w-0">
                <Card className={cn('flex h-full flex-col gap-4 rounded-2xl p-5', concluida && 'border-success/50')}>
                  <div className="flex items-start gap-3">
                    <StatIcon icon={Target} color={concluida ? 'var(--success)' : 'var(--primary)'} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-semibold">{m.nome}</p>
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
                    <span className={cn('num text-2xl font-semibold', concluida && 'text-success')}>{fmtVal(valorAtual)}</span>
                    <span className="num text-sm text-muted-foreground">de {fmtVal(m.valorAlvo)}</span>
                  </div>

                  <ProgressBar pct={p.pct} color={concluida ? 'var(--success)' : 'var(--primary)'} height="h-2" className="rounded-full" />

                  <div className="flex items-start justify-between gap-3 text-xs">
                    <span className="text-muted-foreground">
                      {concluida
                        ? 'Objetivo concluído!'
                        : p.mesesNecessarios != null
                          ? `Faltam ${fmtVal(p.falta)} · ~${meses(p.mesesNecessarios)}`
                          : `Faltam ${fmtVal(p.falta)}`}
                    </span>
                    <span className={cn('num shrink-0 font-semibold', concluida && 'text-success')}>{p.pct.toFixed(0)}%</span>
                  </div>

                  {emRisco ? (
                    <p className="flex items-start gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs leading-relaxed text-warning">
                      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                      Prazo em risco: no ritmo atual leva ~{meses(p.mesesNecessarios as number)}, e o prazo é em {meses(noPrazo as number)}.
                    </p>
                  ) : null}
                  {m.usaSaldoAtual ? (
                    <p className="text-xs text-muted-foreground">Atualiza sozinha com o seu saldo atual</p>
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
    </PageShell>
  );
}
