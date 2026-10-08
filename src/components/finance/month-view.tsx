import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Download, FileText, Landmark, Pencil, Plus,
  Receipt, Trash2, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Reveal } from '@/components/ui/reveal';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import type { LancamentoEditing } from './lancamento-modal';
import {
  CATS_VIEW, SEM_CAT, MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type Lancamento, type MesId,
  type MetaCategoria, type MetaNomeada, type Recorrente, dataCurtaLanc, ordenarPorData,
} from '@/lib/finance/constants';
import {
  calcularPrevisoes, calcularScore, computeMes, computeSaldos, explicarScore, fmt, fmtVal, getMeta, pct,
} from '@/lib/finance/logic';
import { CAT_LUCIDE, CAT_VARS } from '@/lib/finance/theme';
import { exportarCSV, exportarPDF } from '@/lib/finance/export';
import { deleteLancamento } from '@/lib/finance/data';
import { RecorrentesAviso } from './recorrentes-aviso';
import { cn } from '@/lib/utils';
import { FloatingAddButton } from './floating-add-button';
import { filterTransactionKind } from '@/lib/finance/transaction-filter';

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
const slugCat = (cat: string) =>
  cat.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');

function dataCurta(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

export function MonthView({
  uid, mesId, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onEditarLancamento, onEditarMeta, onChanged,
}: Props) {
  const [toDelete, setToDelete] = useState<Lancamento | null>(null);
  const search = useSearch({ from: '/_app/mes/$mes' });
  const navigate = useNavigate({ from: '/mes/$mes' });
  const rendimentosOnly = search.tipo === 'rendimento';
  const [filtro, setFiltro] = useState<'todos' | 'saidas' | 'entradas'>(() => rendimentosOnly ? 'entradas' : 'todos');
  const setRendimentosOnly = (v: boolean) => {
    if (v === rendimentosOnly) return;
    navigate({ search: (p) => ({ ...p, tipo: v ? 'rendimento' : undefined, ...(v ? { categoria: undefined } : {}) }), replace: true, resetScroll: false });
  };
  const catAtiva = CATS_VIEW.find((cat) => slugCat(cat) === search.categoria) ?? null;
  const setCategoria = (cat: string | null) =>
    navigate({ search: (p) => ({ ...p, categoria: cat ? slugCat(cat) : undefined }), replace: true, resetScroll: false });
  const listaRef = useRef<HTMLElement>(null);
  // Reseta o filtro para "Todos" quando o mês (ou ano) muda — não na primeira montagem.
  const mesAnterior = useRef(`${ano}-${mesId}`);
  useEffect(() => {
    const k = `${ano}-${mesId}`;
    if (mesAnterior.current !== k) {
      mesAnterior.current = k;
      setFiltro('todos');
      if (search.categoria || search.tipo) navigate({ search: (p) => ({ ...p, categoria: undefined, tipo: undefined }), replace: true, resetScroll: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesId, ano]);
  function clicarCategoriaTabela(cat: string) {
    setRendimentosOnly(false);
    if (catAtiva === cat) { setCategoria(null); return; }
    setCategoria(cat);
    requestAnimationFrame(() => listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  const idx = MESES_IDS.indexOf(mesId);
  const mesNome = MESES_NOMES[idx];
  const c = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAnterior = idx === 0 ? saldoInicial : saldos[MESES_IDS[idx - 1]];
  const meta = getMeta(metas, mesId);
  const bateuMeta = c.economiaReal >= meta;
  const score = calcularScore(data, metas, saldoInicial, mesId, ajustes);
  const explic = explicarScore(data, metas, saldoInicial, mesId, ajustes);
  const scoreComponentes = [
    { label: 'Meta', valor: score.componentes.notaMeta, maximo: 30 },
    { label: 'Gasto', valor: score.componentes.notaGasto, maximo: 25 },
    { label: 'Constância', valor: score.componentes.notaConstancia, maximo: 20 },
    { label: 'Tendência', valor: score.componentes.notaTendencia, maximo: 15 },
    { label: 'Diversificação', valor: score.componentes.notaDiversificacao, maximo: 10 },
  ];
  const prev = calcularPrevisoes(data, saldoInicial, mesId, ajustes);
  const d = data[mesId];
  const lancamentos: Array<{ item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' }> = ordenarPorData([
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ]);
  function verTodosRendimentos() {
    setFiltro('entradas');
    setRendimentosOnly(true);
    if (catAtiva) setCategoria(null);
    requestAnimationFrame(() => listaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
  const casaCategoria = (l: { item: Lancamento; tipo: string }, cat: string) =>
    cat === SEM_CAT ? l.tipo === 'gastos' && !l.item.categoria : l.item.categoria === cat;
  const chips = CATS_VIEW.map((cat, i) => ({
    cat, i, count: lancamentos.filter((l) => casaCategoria(l, cat)).length,
  })).filter((x) => x.count > 0);
  const porTipo = filterTransactionKind(lancamentos, rendimentosOnly);
  const daCategoria = catAtiva ? porTipo.filter((l) => casaCategoria(l, catAtiva)) : porTipo;
  const totalSaidas = daCategoria.filter((l) => l.tipo === 'gastos').length;
  const totalEntradas = daCategoria.length - totalSaidas;
  const totalTodos = daCategoria.length;
  const categorias = CATS_VIEW.map((cat, i) => ({
    cat,
    color: CAT_VARS[i],
    total: c.catWeeks[cat].reduce((a, b) => a + b, 0),
    limite: metasCategorias.find((m) => m.mes === mesId && m.categoria === cat)?.valorLimite,
  })).filter(({ total, limite }) => total > 0 || limite).sort((a, b) => b.total - a.total);
  const maiorCategoria = Math.max(...categorias.map(({ total }) => total), 1);
  const lancamentosFiltrados =
    filtro === 'saidas' ? daCategoria.filter((l) => l.tipo === 'gastos')
    : filtro === 'entradas' ? daCategoria.filter((l) => l.tipo !== 'gastos')
    : daCategoria;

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 pb-28 pt-2 lg:pb-10">
      <Reveal>
        <header className="border-b border-border pb-8">
          <div className="grid grid-cols-1 items-center gap-3 sm:flex sm:flex-wrap sm:justify-between">
            <p className="min-w-0 font-display text-sm font-medium text-muted-foreground">{mesNome} de {ano}</p>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => exportarCSV(data, ano, mesId)} aria-label="Exportar CSV do mês">
                <Download className="size-4" /><span className="hidden sm:inline">CSV</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => exportarPDF(data, metas, metasNomeadas, saldoInicial, ano, mesId, ajustes)} aria-label="Exportar relatório PDF">
                <FileText className="size-4" /><span className="hidden sm:inline">PDF</span>
              </Button>
              <Button onClick={onNovoLancamento} size="sm"><Plus className="size-4" /> Novo lançamento</Button>
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.55fr)] lg:items-end">
            <div>
              <p className="text-sm text-muted-foreground">Saldo acumulado</p>
              <h1 className="num mt-2 text-4xl font-bold leading-none sm:text-5xl lg:text-[3.25rem]">{fmtVal(saldos[mesId])}</h1>
            </div>
            <div className="border-l-2 border-border pl-4">
              <p className={cn('num flex items-center gap-2 text-sm font-semibold', c.economiaReal >= 0 ? 'text-success' : 'text-destructive')}>
                {c.economiaReal >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {c.economiaReal >= 0 ? 'Cresceu' : 'Recuou'} {fmtVal(Math.abs(c.economiaReal))} no mês
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Saldo anterior de {fmtVal(saldoAnterior)}.</p>
            </div>
          </div>

          <section aria-label="Rendimentos do mês" className="mt-8 border-l-2 border-success pl-4">
            <p className="text-sm text-muted-foreground">Rendimentos do mês</p>
            <p className="num mt-1 text-2xl font-bold text-success sm:text-3xl">+{fmtVal(c.totalRend)}</p>
            {d.rendimentos.length > 0 ? (
              <>
                <p className="mt-1 text-xs text-muted-foreground">
                  {d.rendimentos.length} {d.rendimentos.length === 1 ? 'lançamento' : 'lançamentos'}
                  {saldoAnterior > 0 ? ` · ${((c.totalRend / saldoAnterior) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% sobre o saldo anterior` : ''}
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={verTodosRendimentos}>
                  Ver todos ({d.rendimentos.length}) <ArrowRight className="size-4" />
                </Button>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">Nenhum rendimento neste mês ainda.</p>
            )}
          </section>

          <div className="mt-8 grid grid-cols-3 border-y border-border py-4">
            <div className="min-w-0 pr-3 sm:pr-6">
              <p className="text-xs text-muted-foreground">Entradas</p>
              <p className="num mt-1 truncate text-base font-semibold text-success sm:text-xl">{fmtVal(c.totalEntradas)}</p>
              <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">Receitas <span className="whitespace-nowrap">{fmtVal(c.totalReceita)}</span></p>
            </div>
            <div className="min-w-0 border-x border-border px-3 sm:px-6">
              <p className="text-xs text-muted-foreground">Saídas</p>
              <p className="num mt-1 truncate text-base font-semibold text-destructive sm:text-xl">{fmtVal(c.totalGastos)}</p>
              <p className="mt-1 hidden text-xs text-muted-foreground sm:block">{pct(c.totalGastos, c.totalEntradas)}% das entradas</p>
            </div>
            <div className="min-w-0 pl-3 sm:pl-6">
              <p className="text-xs text-muted-foreground">Economia</p>
              <p className={cn('num mt-1 truncate text-base font-semibold sm:text-xl', c.economiaReal >= 0 ? 'text-success' : 'text-destructive')}>{fmtVal(c.economiaReal)}</p>
              <p className="mt-1 hidden text-xs text-muted-foreground sm:block">{bateuMeta ? 'Meta alcançada' : `Meta de ${fmtVal(meta)}`}</p>
            </div>
          </div>
        </header>
      </Reveal>

      <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data}
        recorrentes={recorrentes} onChanged={onChanged} />

      <Reveal>
      <section className="grid border-y border-border lg:grid-cols-3">
        {/* Meta do mês */}
        <div className="flex flex-col gap-3 py-6 lg:pr-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">Meta do mês</h2>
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
        </div>

        {/* Score */}
        <div className="flex flex-col gap-3 border-t border-border py-6 lg:border-l lg:border-t-0 lg:px-7">
          <h2 className="font-display text-lg font-semibold">Score financeiro</h2>
          <div className="flex items-end gap-2">
            <span className={cn('num text-4xl font-bold leading-none', scoreTone(score.total))}>{score.total}</span>
            <span className="pb-1 text-sm text-muted-foreground">/100</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {scoreComponentes.map(({ label, valor, maximo }) => {
              const percentual = (valor / maximo) * 100;
              return (
                <div key={label}>
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="font-medium">{label}</span>
                    <span className="num text-muted-foreground">{valor.toFixed(1)} / {maximo}</span>
                  </div>
                  <ProgressBar pct={percentual} color={scoreColor(percentual)} height="h-1" className="mt-1.5" />
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            {explic.texto}
            {explic.diff !== 0 ? (
              <span className={cn('ml-1 font-semibold', explic.diff > 0 ? 'text-success' : 'text-destructive')}>
                {explic.diff > 0 ? '▲' : '▼'} {Math.abs(explic.diff)}
              </span>
            ) : null}
          </p>
        </div>

        {/* Previsões */}
        <div className="flex flex-col gap-3 border-t border-border py-6 lg:border-l lg:border-t-0 lg:pl-7">
          <h2 className="font-display text-lg font-semibold">Previsões</h2>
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
            <p className="border-l-2 border-destructive pl-3 text-xs text-destructive">
              No ritmo atual seu saldo zera em {prev.mesesAteZerar} meses.
            </p>
          ) : null}
        </div>
      </section>
      </Reveal>

      {/* Gastos por categoria x semana */}
      <Reveal className="min-w-0">
      <section className="min-w-0 border-t border-border pt-5">
        <div>
          <h2 className="font-display text-xl font-semibold">Gastos por categoria</h2>
          <p className="mt-1 text-sm text-muted-foreground">Distribuição do mês e acompanhamento dos limites.</p>
        </div>
        <div className="mt-6 grid gap-x-12 gap-y-4 md:grid-cols-2">
          {categorias.map(({ cat, color, total, limite }) => {
            const usoPct = limite && limite > 0 ? (total / limite) * 100 : 0;
            const estourou = !!limite && total > limite;
            return (
              <div key={cat}>
                <div className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="truncate font-medium">{cat}</span>
                  <span className={cn('num shrink-0', estourou ? 'text-destructive' : 'text-muted-foreground')}>{fmtVal(total)} · {pct(total, c.totalGastos)}%</span>
                </div>
                <div className="mt-2 h-1 w-full overflow-hidden rounded-sm bg-muted">
                  <div className="h-full rounded-sm" style={{ width: `${pct(total, maiorCategoria)}%`, backgroundColor: color }} />
                </div>
                <p className={cn('mt-1.5 text-xs', estourou ? 'text-destructive' : 'text-muted-foreground')}>
                  {limite ? `${Math.round(usoPct)}% do limite de ${fmtVal(limite)}` : 'Sem limite definido'}
                </p>
              </div>
            );
          })}
          {categorias.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum gasto registrado neste mês.</p> : null}
        </div>
        <div className="mt-8 overflow-x-auto border-y border-border">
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
            {CATS_VIEW.map((cat, i) => {
              const weeks = c.catWeeks[cat];
              if (cat === SEM_CAT && weeks.every((v) => v === 0)) return null;
              const total = weeks.reduce((a, b) => a + b, 0);
              const Icon = CAT_LUCIDE[i];
              const limite = metasCategorias.find((m) => m.mes === mesId && m.categoria === cat)?.valorLimite;
              const usoPct = limite && limite > 0 ? (total / limite) * 100 : 0;
              const estourou = !!limite && total > limite;
              const perto = !!limite && !estourou && usoPct >= 90;
              return (
                <TableRow key={cat}
                  onClick={() => clicarCategoriaTabela(cat)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicarCategoriaTabela(cat); } }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={catAtiva === cat}
                  title={catAtiva === cat ? 'Remover filtro' : `Filtrar lançamentos por ${cat}`}
                  className={cn('cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring', catAtiva === cat && 'bg-primary/10 shadow-[inset_2px_0_0_var(--primary)] hover:bg-primary/15')}>
                  <TableCell>
                    <span className="flex items-center gap-2 whitespace-nowrap">
                      <Icon className="size-3.5 shrink-0" style={{ color: CAT_VARS[i] }} />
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
                  {fmt(CATS_VIEW.reduce((a, cat) => a + c.catWeeks[cat][w], 0))}
                </TableCell>
              ))}
              <TableCell className="num text-right text-xs font-bold text-destructive">{fmt(c.totalGastos)}</TableCell>
              <TableCell />
              <TableCell />
              <TableCell className="text-right text-xs text-muted-foreground">100%</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        </div>
      </section>
      </Reveal>

      {/* Lançamentos */}
      <Reveal>
      <section ref={listaRef} className="flex scroll-mt-24 flex-col gap-3">
        <h2 className="font-display text-xl font-semibold">
          Lançamentos do mês
          {rendimentosOnly ? <span> · Rendimentos</span> : null}
          {catAtiva ? <span> · {catAtiva}</span> : null}
          {' '}<span className="text-sm font-normal text-muted-foreground">({totalTodos})</span>
        </h2>
        <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
          {chips.length > 0 ? (
            <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:pb-0" role="group" aria-label="Filtrar por categoria">
              {chips.map(({ cat, i, count }) => {
                const ativo = catAtiva === cat;
                const Icon = CAT_LUCIDE[i];
                return (
                  <button key={cat} type="button" aria-pressed={ativo}
                    onClick={() => { setRendimentosOnly(false); setCategoria(ativo ? null : cat); }}
                    className={cn('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm border px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                      ativo ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground')}>
                    <Icon className="size-3.5" style={{ color: CAT_VARS[i] }} />
                    {cat} <span className="num">· {count}</span>
                    {ativo ? <X className="size-3.5" aria-label="Limpar filtro" /> : null}
                  </button>
                );
              })}
            </div>
          ) : <span />}
          <ToggleGroup
            type="single"
            value={filtro}
            onValueChange={(v) => { if (v) { setFiltro(v as 'todos' | 'saidas' | 'entradas'); setRendimentosOnly(false); } }}
            variant="outline"
            size="sm"
            className="shrink-0 self-start rounded-sm border border-border bg-muted/30 p-0.5 lg:self-auto"
            aria-label="Filtrar lançamentos"
          >
            <ToggleGroupItem value="todos" className="group gap-1.5 rounded-sm px-3 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
              Todos <span className="num text-muted-foreground group-data-[state=on]:font-semibold group-data-[state=on]:text-primary-foreground">({totalTodos})</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="saidas" className="group gap-1.5 rounded-sm px-3 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
              Saídas <span className="num text-muted-foreground group-data-[state=on]:font-semibold group-data-[state=on]:text-primary-foreground">({totalSaidas})</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="entradas" className="group gap-1.5 rounded-sm px-3 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
              Entradas <span className="num text-muted-foreground group-data-[state=on]:font-semibold group-data-[state=on]:text-primary-foreground">({totalEntradas})</span>
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {rendimentosOnly ? <div>
          <Button variant="outline" size="sm" onClick={() => setRendimentosOnly(false)}>
            Rendimentos <X className="size-3.5" aria-label="Limpar filtro de rendimentos" />
          </Button>
        </div> : null}
        {lancamentosFiltrados.length === 0 && catAtiva ? (
          <div className="flex flex-col items-start gap-3 border-y border-border py-8">
            <p className="text-sm text-muted-foreground">Nenhum lançamento nesta categoria{filtro !== 'todos' ? ' com este filtro' : ''}.</p>
            <Button variant="outline" size="sm" onClick={() => setCategoria(null)}><X className="size-4" /> Limpar filtro</Button>
          </div>
        ) : lancamentosFiltrados.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Nenhum lançamento neste mês"
            sub={`Adicione gastos, receitas e rendimentos de ${mesNome} para acompanhar sua evolução.`}
          />
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {lancamentosFiltrados.map(({ item, tipo }) => {
              const isGasto = tipo === 'gastos';
              return (
                <div key={item.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto_auto] items-center gap-3 py-3.5">
                  <span className="num text-xs text-muted-foreground">{dataCurtaLanc(item.data)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                      {item.origem === 'open_finance' ? (
                        <Landmark className="size-3.5 shrink-0 text-muted-foreground" aria-label="Importado do Open Finance" />
                      ) : null}
                      <span className="truncate">
                        {item.descricao || (isGasto ? item.categoria : tipo === 'receitas' ? 'Receita' : 'Rendimento')}
                      </span>
                      {tipo === 'rendimentos' ? (
                        <span className="shrink-0 rounded-sm border border-success/40 px-1.5 py-px text-[10px] font-medium text-success">Rendimento</span>
                      ) : null}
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
                </div>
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
      <FloatingAddButton onClick={onNovoLancamento} />
    </div>
  );
}
