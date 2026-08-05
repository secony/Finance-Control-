import { useEffect, useState } from 'react';
import {
  ArrowDownRight, ArrowUpRight, Download, FileText, Landmark, Pencil, PiggyBank, Plus,
  Receipt, Target, Trash2, TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { KpiCard } from './kpi-card';
import { Reveal } from '@/components/ui/reveal';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import type { LancamentoEditing } from './lancamento-modal';
import {
  CATS, MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type Lancamento, type MesId,
  type MetaCategoria, type MetaNomeada, type Recorrente,
} from '@/lib/finance/constants';
import {
  calcularPrevisoes, calcularScore, computeMes, computeSaldos, explicarScore, fmt, fmtVal, getMeta, pct,
} from '@/lib/finance/logic';
import { CAT_LUCIDE, CAT_VARS, catColor, catIcon } from '@/lib/finance/theme';
import { exportarCSV, exportarPDF } from '@/lib/finance/export';
import { deleteLancamento } from '@/lib/finance/data';
import { RecorrentesAviso } from './recorrentes-aviso';
import { cn } from '@/lib/utils';

interface Props {
  uid: string;
  mesId: MesId;
  ano: number;
  data: AnoData;
  metas: Record<string, number>;
  metasNomeadas: MetaNomeada[];
  metasCategorias: MetaCategoria[];
  recorrentes: Recorrente[];
  ajustes: AjusteSaldo[];
  saldoInicial: number;
  onNovoLancamento: () => void;
  onEditarLancamento: (e: LancamentoEditing) => void;
  onEditarMeta: () => void;
  onChanged: () => void;
}

const scoreTone = (s: number) =>
  s >= 70 ? 'text-success' : s >= 40 ? 'text-warning' : 'text-destructive';
const scoreColor = (s: number) =>
  s >= 70 ? 'var(--success)' : s >= 40 ? 'var(--warning)' : 'var(--destructive)';
const scoreLabel = (s: number) =>
  s >= 85 ? 'Excelente' : s >= 70 ? 'Muito bom' : s >= 55 ? 'Bom' : s >= 40 ? 'Regular' : 'Precisa atenção';

export function MonthView({
  uid, mesId, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onEditarLancamento, onEditarMeta, onChanged,
}: Props) {
  const [toDelete, setToDelete] = useState<Lancamento | null>(null);
  const [filtro, setFiltro] = useState<'todos' | 'saidas' | 'entradas'>('todos');
  // Reseta o filtro para "Todos" sempre que o mês (ou ano) muda.
  useEffect(() => { setFiltro('todos'); }, [mesId, ano]);
  const idx = MESES_IDS.indexOf(mesId);
  const mesNome = MESES_NOMES[idx];
  const c = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAnterior = idx === 0 ? saldoInicial : saldos[MESES_IDS[idx - 1]];
  const meta = getMeta(metas, mesId);
  const bateuMeta = c.economiaReal >= meta;
  const score = calcularScore(data, metas, saldoInicial, mesId);
  const explic = explicarScore(data, metas, saldoInicial, mesId);
  const prev = calcularPrevisoes(data, saldoInicial, mesId);
  const d = data[mesId];
  const lancamentos: Array<{ item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' }> = [
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ];
  const totalSaidas = d.gastos.length;
  const totalEntradas = d.receitas.length + d.rendimentos.length;
  const totalTodos = lancamentos.length;
  const lancamentosFiltrados =
    filtro === 'saidas' ? lancamentos.filter((l) => l.tipo === 'gastos')
    : filtro === 'entradas' ? lancamentos.filter((l) => l.tipo !== 'gastos')
    : lancamentos;

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await deleteLancamento(toDelete.id);
      toast.success('Lançamento excluído.');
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
          <h1 className="truncate font-display text-2xl font-bold tracking-tight sm:text-3xl">
            {mesNome} <span className="text-muted-foreground">{ano}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Saldo anterior <span className="num">{fmtVal(saldoAnterior)}</span> · atual{' '}
            <strong className="num text-primary">{fmtVal(saldos[mesId])}</strong>
          </p>
        </div>
        <Button onClick={onNovoLancamento} className="shrink-0">
          <Plus className="size-4" /> Novo lançamento
        </Button>
      </header>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => exportarCSV(data, ano, mesId)}>
          <Download className="size-4" /> CSV do mês
        </Button>
        <Button variant="outline" size="sm"
          onClick={() => exportarPDF(data, metas, metasNomeadas, saldoInicial, ano, mesId)}>
          <FileText className="size-4" /> Relatório PDF
        </Button>
      </div>

      <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data}
        recorrentes={recorrentes} onChanged={onChanged} />

      <Reveal>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Entradas" value={fmtVal(c.totalEntradas)} tone="success"
          sub={`Receita ${fmtVal(c.totalReceita)} · Rend. ${fmtVal(c.totalRend)}`} />
        <KpiCard label="Gastos" value={fmtVal(c.totalGastos)} tone="danger"
          sub={`${pct(c.totalGastos, c.totalEntradas)}% das entradas`} />
        <KpiCard label="Economia Real" value={fmtVal(c.economiaReal)}
          tone={c.economiaReal >= 0 ? 'success' : 'danger'}
          badge={{ text: bateuMeta ? '✓ meta batida' : `meta ${fmtVal(meta)}`, tone: bateuMeta ? 'success' : 'danger' }} />
        <KpiCard label="Saldo Acumulado" value={fmtVal(saldos[mesId])} tone="accent"
          sub={`Anterior ${fmtVal(saldoAnterior)}`} />
      </div>
      </Reveal>

      <Reveal>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Meta do mês */}
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Target className="size-4" /> Meta do mês
            </span>
            <Button variant="ghost" size="sm" onClick={onEditarMeta}>
              <Pencil className="size-3.5" /> Editar
            </Button>
          </div>
          <p className="num text-2xl font-bold">{fmtVal(meta)}</p>
          <ProgressBar pct={meta > 0 ? (c.economiaReal / meta) * 100 : 0}
            color={bateuMeta ? 'var(--success)' : 'var(--warning)'} />
          <p className="text-xs text-muted-foreground">
            {bateuMeta
              ? `Você superou a meta em ${fmtVal(c.economiaReal - meta)}.`
              : `Faltam ${fmtVal(Math.max(0, meta - c.economiaReal))} para bater a meta.`}
          </p>
        </Card>

        {/* Score */}
        <Card className="flex flex-col gap-3 p-4">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <TrendingUp className="size-4" /> Score financeiro
          </span>
          <div className="flex items-end gap-2">
            <span className={cn('num text-4xl font-bold leading-none', scoreTone(score.total))}>{score.total}</span>
            <span className="pb-1 text-sm text-muted-foreground">/100 · {scoreLabel(score.total)}</span>
          </div>
          <ProgressBar pct={score.total} color={scoreColor(score.total)} />
          <p className="text-xs text-muted-foreground">
            {explic.texto}
            {explic.diff !== 0 ? (
              <span className={cn('ml-1 font-semibold', explic.diff > 0 ? 'text-success' : 'text-destructive')}>
                {explic.diff > 0 ? '▲' : '▼'} {Math.abs(explic.diff)}
              </span>
            ) : null}
          </p>
        </Card>

        {/* Previsões */}
        <Card className="flex flex-col gap-3 p-4">
          <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <PiggyBank className="size-4" /> Previsões
          </span>
          <div className="flex flex-col gap-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Média de economia</span>
              <span className={cn('num font-semibold', prev.mediaEconomia >= 0 ? 'text-success' : 'text-destructive')}>
                {fmtVal(prev.mediaEconomia)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Em 6 meses</span>
              <span className="num font-semibold">{fmtVal(prev.saldoEm6Meses)}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Em 12 meses</span>
              <span className="num font-semibold">{fmtVal(prev.saldoEm12Meses)}</span>
            </div>
          </div>
          {prev.mesesAteZerar != null ? (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
              No ritmo atual seu saldo zera em {prev.mesesAteZerar} meses.
            </p>
          ) : null}
        </Card>
      </div>
      </Reveal>

      {/* Gastos por categoria x semana */}
      <Reveal className="min-w-0">
      <Card className="min-w-0 overflow-x-auto p-0">
        <div className="p-4 pb-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Gastos por Categoria e Semana
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Categoria</TableHead>
              {[1, 2, 3, 4].map((w) => <TableHead key={w} className="text-right">Sem {w}</TableHead>)}
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Limite</TableHead>
              <TableHead className="min-w-32">Uso do limite</TableHead>
              <TableHead className="text-right">%</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {CATS.map((cat, i) => {
              const weeks = c.catWeeks[cat];
              const total = weeks.reduce((a, b) => a + b, 0);
              const Icon = CAT_LUCIDE[i];
              const limite = metasCategorias.find((m) => m.mes === mesId && m.categoria === cat)?.valorLimite;
              const usoPct = limite && limite > 0 ? (total / limite) * 100 : 0;
              const estourou = !!limite && total > limite;
              const perto = !!limite && !estourou && usoPct >= 90;
              return (
                <TableRow key={cat}>
                  <TableCell>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <span className="grid size-6 shrink-0 place-items-center rounded-md"
                        style={{ background: `color-mix(in oklab, ${CAT_VARS[i]} 18%, transparent)`, color: CAT_VARS[i] }}>
                        <Icon className="size-3" />
                      </span>
                      {cat}
                    </span>
                  </TableCell>
                  {weeks.map((v, w) => (
                    <TableCell key={w} className={cn('num text-right text-xs', v === 0 && 'text-muted-foreground')}>{fmt(v)}</TableCell>
                  ))}
                  <TableCell className={cn('num text-right text-xs font-semibold',
                    estourou && 'text-destructive', perto && 'text-warning')}>{fmt(total)}</TableCell>
                  <TableCell className="num text-right text-xs text-muted-foreground">
                    {limite ? fmtVal(limite) : '—'}
                  </TableCell>
                  <TableCell className="min-w-32">
                    {limite ? (
                      <div className="flex flex-col gap-1">
                        <ProgressBar pct={usoPct}
                          color={estourou ? 'var(--destructive)' : perto ? 'var(--warning)' : 'var(--success)'} />
                        <span className={cn('num text-[10px]',
                          estourou ? 'text-destructive' : perto ? 'text-warning' : 'text-muted-foreground')}>
                          {estourou
                            ? `Estourou ${fmtVal(total - limite)}`
                            : perto
                              ? `Faltam ${fmtVal(limite - total)} p/ estourar`
                              : `${Math.round(usoPct)}% do limite`}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">Sem limite</span>
                    )}
                  </TableCell>
                  <TableCell className="num text-right text-xs text-muted-foreground">
                    {c.totalGastos > 0 ? pct(total, c.totalGastos) + '%' : '—'}
                  </TableCell>
                </TableRow>
              );
            })}
            <TableRow className="bg-muted/40">
              <TableCell className="font-semibold">Total</TableCell>
              {[0, 1, 2, 3].map((w) => (
                <TableCell key={w} className="num text-right text-xs font-semibold">
                  {fmt(CATS.reduce((a, cat) => a + c.catWeeks[cat][w], 0))}
                </TableCell>
              ))}
              <TableCell className="num text-right text-xs font-bold text-destructive">{fmt(c.totalGastos)}</TableCell>
              <TableCell />
              <TableCell />
              <TableCell className="text-right text-xs text-muted-foreground">100%</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Card>
      </Reveal>

      {/* Lançamentos */}
      <Reveal>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Lançamentos do mês ({totalTodos})
          </p>
          <ToggleGroup
            type="single"
            value={filtro}
            onValueChange={(v) => { if (v) setFiltro(v as 'todos' | 'saidas' | 'entradas'); }}
            variant="outline"
            size="sm"
            className="rounded-lg border bg-muted/30 p-0.5"
            aria-label="Filtrar lançamentos"
          >
            <ToggleGroupItem value="todos" className="gap-1.5 rounded-md px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary">
              Todos <span className="num text-muted-foreground data-[state=on]:text-primary-foreground">({totalTodos})</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="saidas" className="gap-1.5 rounded-md px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary">
              Saídas <span className="num text-muted-foreground data-[state=on]:text-primary-foreground">({totalSaidas})</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="entradas" className="gap-1.5 rounded-md px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:border-primary">
              Entradas <span className="num text-muted-foreground data-[state=on]:text-primary-foreground">({totalEntradas})</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {lancamentosFiltrados.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Nenhum lançamento neste mês"
            sub={`Adicione gastos, receitas e rendimentos de ${mesNome} para acompanhar sua evolução.`}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {lancamentosFiltrados.map(({ item, tipo }) => {
              const isGasto = tipo === 'gastos';
              const Icon = isGasto ? catIcon(item.categoria) : tipo === 'receitas' ? ArrowUpRight : TrendingUp;
              const color = isGasto ? catColor(item.categoria) : 'var(--success)';
              return (
                <Card key={item.id} className="flex items-center gap-3 p-3 transition-colors hover:border-primary/40">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl"
                    style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}>
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {item.origem === 'open_finance' ? (
                        <Landmark className="size-3.5 shrink-0 text-muted-foreground" aria-label="Importado do Open Finance" />
                      ) : null}
                      <span className="truncate">
                        {item.descricao || (isGasto ? item.categoria : tipo === 'receitas' ? 'Receita' : 'Rendimento')}
                      </span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {isGasto
                        ? (item.categoria ?? <span className="text-warning">Sem categoria</span>)
                        : tipo === 'receitas' ? 'Receita' : 'Rendimento'}
                      {item.semana ? ` · Semana ${item.semana}` : ''}
                    </p>
                  </div>
                  <span className={cn('num shrink-0 text-sm font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                    {isGasto ? '−' : '+'}{fmtVal(item.valor)}
                  </span>
                  <div className="flex shrink-0 items-center">
                    <Button variant="ghost" size="icon" aria-label="Editar lançamento"
                      onClick={() => onEditarLancamento({ mesId, tipo, item })}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Excluir lançamento"
                      className="text-destructive hover:text-destructive" onClick={() => setToDelete(item)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
      </Reveal>

      <AlertDialog open={!!toDelete} onOpenChange={(v) => !v && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir lançamento?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? `${toDelete.descricao || toDelete.categoria || 'Lançamento'} · ${fmtVal(toDelete.valor)}. Esta ação não pode ser desfeita.` : ''}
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

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowDownRight className="size-3.5" />
        Dados sincronizados automaticamente entre seus dispositivos.
      </div>
    </div>
  );
}
