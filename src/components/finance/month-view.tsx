import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import {
  ArrowDownLeft, ArrowDownRight, ArrowRight, ArrowUpRight, Download, FileText, Landmark, Pencil, Plus,
  Receipt, Trash2, TrendingUp, X,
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
import { Card } from '@/components/ui/card';
import { Reveal } from '@/components/ui/reveal';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import { SectionCard } from './section-card';
import { CategoryIcon, StatIcon } from './category-icon';
import { RoscaCategorias, type FatiaRosca } from './rosca-categorias';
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
const TIPO_UNICO = { gastos: 'gasto', receitas: 'receita', rendimentos: 'rendimento' } as const;

export function MonthView({
  uid, mesId, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onEditarLancamento, onEditarMeta, onChanged,
}: Props) {
  const [toDelete, setToDelete] = useState<Lancamento | null>(null);
  const [mostrarSemanas, setMostrarSemanas] = useState(false);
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
  const fatias: FatiaRosca[] = categorias
    .filter(({ total }) => total > 0)
    .map(({ cat, color, total }) => ({ categoria: cat, valor: total, cor: color }));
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

  const toggleCls = 'group gap-1.5 rounded-lg px-3 data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground';
  const toggleNum = 'num text-muted-foreground group-data-[state=on]:font-semibold group-data-[state=on]:text-primary-foreground';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-28 pt-2 lg:pb-10">
      <h1 className="sr-only">{mesNome} de {ano}</h1>

      <Reveal>
        <section aria-label="Saldo do mês">
          <div className="rounded-3xl bg-hero px-5 pb-16 pt-5 text-hero-foreground sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-sm font-medium text-hero-muted">{mesNome} de {ano}</p>
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" size="sm" onClick={() => exportarCSV(data, ano, mesId)} aria-label="Exportar CSV do mês"
                  className="text-hero-foreground hover:bg-white/10 hover:text-hero-foreground">
                  <Download className="size-4" /><span className="hidden sm:inline">CSV</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => exportarPDF(data, metas, metasNomeadas, saldoInicial, ano, mesId, ajustes)} aria-label="Exportar relatório PDF"
                  className="text-hero-foreground hover:bg-white/10 hover:text-hero-foreground">
                  <FileText className="size-4" /><span className="hidden sm:inline">PDF</span>
                </Button>
                <Button size="sm" onClick={onNovoLancamento}
                  className="hidden border-transparent bg-white/15 text-hero-foreground hover:bg-white/25 lg:inline-flex">
                  <Plus className="size-4" /> Novo lançamento
                </Button>
              </div>
            </div>
            <p className="mt-8 text-sm text-hero-muted">Saldo acumulado</p>
            <p className="num mt-1 text-4xl font-bold leading-none sm:text-5xl">{fmtVal(saldos[mesId])}</p>
            <p className="num mt-3 flex flex-wrap items-center gap-x-2 text-sm font-medium">
              <span className="flex items-center gap-1.5">
                {c.economiaReal >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {c.economiaReal >= 0 ? 'Cresceu' : 'Recuou'} {fmtVal(Math.abs(c.economiaReal))} no mês
              </span>
              <span className="font-normal text-hero-muted">· saldo anterior de {fmtVal(saldoAnterior)}</span>
            </p>
          </div>

          <div className="-mt-10 grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 sm:px-6">
            <Card className="min-w-0 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <StatIcon icon={ArrowDownLeft} color="var(--success)" className="size-8" />
                <span className="text-sm text-muted-foreground">Entradas</span>
              </div>
              <p className="num mt-3 truncate text-lg font-semibold text-success sm:text-xl">{fmtVal(c.totalEntradas)}</p>
              <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                Receitas <span className="num whitespace-nowrap">{fmtVal(c.totalReceita)}</span>
              </p>
            </Card>
            <Card className="min-w-0 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <StatIcon icon={ArrowUpRight} color="var(--destructive)" className="size-8" />
                <span className="text-sm text-muted-foreground">Saídas</span>
              </div>
              <p className="num mt-3 truncate text-lg font-semibold text-destructive sm:text-xl">{fmtVal(c.totalGastos)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{pct(c.totalGastos, c.totalEntradas)}% das entradas</p>
            </Card>
            <Card className="col-span-2 min-w-0 rounded-2xl p-4 sm:col-span-1">
              <span className="text-sm text-muted-foreground">Economia</span>
              <p className={cn('num mt-2 truncate text-lg font-semibold sm:text-xl', c.economiaReal >= 0 ? 'text-success' : 'text-destructive')}>
                {c.economiaReal < 0 ? '−' : ''}{fmtVal(Math.abs(c.economiaReal))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{bateuMeta ? 'Meta alcançada' : `Meta de ${fmtVal(meta)}`}</p>
            </Card>
          </div>
        </section>
      </Reveal>

      <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data}
        recorrentes={recorrentes} onChanged={onChanged} />

      <Reveal>
        <Card aria-label="Rendimentos do mês" className="flex flex-wrap items-center gap-4 rounded-2xl p-5">
          <StatIcon icon={TrendingUp} color="var(--success)" className="size-11" />
          <div className="min-w-0 flex-1 basis-48">
            <p className="text-sm text-muted-foreground">Rendimentos do mês</p>
            <p className="num mt-0.5 text-2xl font-bold text-success">+{fmtVal(c.totalRend)}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {d.rendimentos.length > 0
                ? `${d.rendimentos.length} ${d.rendimentos.length === 1 ? 'lançamento' : 'lançamentos'}${saldoAnterior > 0 ? ` · ${((c.totalRend / saldoAnterior) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% sobre o saldo anterior` : ''}`
                : 'Nenhum rendimento neste mês ainda.'}
            </p>
          </div>
          {d.rendimentos.length > 0 ? (
            <Button variant="outline" size="sm" onClick={verTodosRendimentos}>
              Ver todos ({d.rendimentos.length}) <ArrowRight className="size-4" />
            </Button>
          ) : null}
        </Card>
      </Reveal>

      <Reveal>
        <div className="grid gap-4 lg:grid-cols-3">
          <SectionCard
            title="Meta do mês"
            action={<Button variant="ghost" size="sm" onClick={onEditarMeta}><Pencil className="size-3.5" /> Editar</Button>}
          >
            <p className="num text-2xl font-bold">{fmtVal(meta)}</p>
            <ProgressBar pct={meta > 0 ? (c.economiaReal / meta) * 100 : 0}
              color={bateuMeta ? 'var(--success)' : 'var(--warning)'} height="h-2" className="mt-3 rounded-full" />
            <p className="mt-3 text-xs text-muted-foreground">
              {bateuMeta
                ? `Você superou a meta em ${fmtVal(c.economiaReal - meta)}.`
                : `Faltam ${fmtVal(Math.max(0, meta - c.economiaReal))} para bater a meta.`}
            </p>
          </SectionCard>

          <SectionCard title="Score financeiro">
            <div className="flex items-end gap-2">
              <span className={cn('num text-4xl font-bold leading-none', scoreTone(score.total))}>{score.total}</span>
              <span className="pb-1 text-sm text-muted-foreground">/100</span>
            </div>
            <div className="mt-4 flex flex-col gap-2.5">
              {scoreComponentes.map(({ label, valor, maximo }) => {
                const percentual = (valor / maximo) * 100;
                return (
                  <div key={label}>
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="font-medium">{label}</span>
                      <span className="num text-muted-foreground">{valor.toFixed(1)} / {maximo}</span>
                    </div>
                    <ProgressBar pct={percentual} color={scoreColor(percentual)} height="h-1.5" className="mt-1.5 rounded-full" />
                  </div>
                );
              })}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {explic.texto}
              {explic.diff !== 0 ? (
                <span className={cn('ml-1 font-semibold', explic.diff > 0 ? 'text-success' : 'text-destructive')}>
                  {explic.diff > 0 ? '▲' : '▼'} {Math.abs(explic.diff)}
                </span>
              ) : null}
            </p>
          </SectionCard>

          <SectionCard title="Previsões">
            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Média de economia</dt>
                <dd className={cn('num font-semibold', prev.mediaEconomia >= 0 ? 'text-success' : 'text-destructive')}>{fmtVal(prev.mediaEconomia)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Em 6 meses</dt>
                <dd className="num font-semibold">{fmtVal(prev.saldoEm6Meses)}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Em 12 meses</dt>
                <dd className="num font-semibold">{fmtVal(prev.saldoEm12Meses)}</dd>
              </div>
            </dl>
            {prev.mesesAteZerar != null ? (
              <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
                No ritmo atual seu saldo zera em {prev.mesesAteZerar} meses.
              </p>
            ) : null}
          </SectionCard>
        </div>
      </Reveal>

      <Reveal className="min-w-0">
        <SectionCard
          title="Gastos por categoria"
          description="Distribuição do mês e acompanhamento dos limites."
          action={
            <Button variant="ghost" size="sm" onClick={() => setMostrarSemanas((v) => !v)} aria-expanded={mostrarSemanas}>
              {mostrarSemanas ? 'Ocultar semanas' : 'Detalhar por semana'}
            </Button>
          }
        >
          {categorias.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum gasto registrado neste mês.</p>
          ) : (
            <div className="grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)]">
              {fatias.length > 0 ? <RoscaCategorias fatias={fatias} total={c.totalGastos} semLegenda /> : <span />}
              <div className="grid gap-x-10 gap-y-5 md:grid-cols-2">
                {categorias.map(({ cat, color, total, limite }) => {
                  const usoPct = limite && limite > 0 ? (total / limite) * 100 : 0;
                  const estourou = !!limite && total > limite;
                  return (
                    <div key={cat}>
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-medium">
                          <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                          <span className="truncate">{cat}</span>
                        </span>
                        <span className={cn('num shrink-0', estourou ? 'text-destructive' : 'text-muted-foreground')}>{fmtVal(total)} · {pct(total, c.totalGastos)}%</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: `${pct(total, maiorCategoria)}%`, backgroundColor: color }} />
                      </div>
                      {limite ? (
                        <p className={cn('mt-1.5 text-xs', estourou ? 'text-destructive' : 'text-muted-foreground')}>
                          {Math.round(usoPct)}% do limite de {fmtVal(limite)}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mostrarSemanas ? (
            <div className="mt-6 overflow-x-auto rounded-xl border border-border">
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
                      <TableRow key={cat} className={cn(catAtiva === cat && 'bg-primary/10')}>
                        <TableCell>
                          <button
                            type="button"
                            aria-pressed={catAtiva === cat}
                            title={catAtiva === cat ? 'Remover filtro' : `Filtrar lançamentos por ${cat}`}
                            onClick={() => clicarCategoriaTabela(cat)}
                            className="flex items-center gap-2 whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55"
                          >
                            <Icon className="size-3.5 shrink-0" style={{ color: CAT_VARS[i] }} />
                            {cat}
                          </button>
                        </TableCell>
                        {weeks.map((v, w) => (
                          <TableCell key={w} className={cn('num text-right text-xs', v === 0 && 'text-muted-foreground')}>{fmt(v)}</TableCell>
                        ))}
                        <TableCell className={cn('num text-right text-xs font-semibold', estourou && 'text-destructive', perto && 'text-warning')}>{fmt(total)}</TableCell>
                        <TableCell className="num text-right text-xs text-muted-foreground">{limite ? fmtVal(limite) : '—'}</TableCell>
                        <TableCell className="min-w-32">
                          {limite ? (
                            <div className="flex flex-col gap-1">
                              <ProgressBar pct={usoPct} className="rounded-full"
                                color={estourou ? 'var(--destructive)' : perto ? 'var(--warning)' : 'var(--success)'} />
                              <span className={cn('num text-xs', estourou ? 'text-destructive' : perto ? 'text-warning' : 'text-muted-foreground')}>
                                {estourou ? `Estourou ${fmtVal(total - limite)}` : perto ? `Faltam ${fmtVal(limite - total)} p/ estourar` : `${Math.round(usoPct)}% do limite`}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">Sem limite</span>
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
          ) : null}
        </SectionCard>
      </Reveal>

      <Reveal>
        <section ref={listaRef} className="scroll-mt-24">
          <SectionCard>
            <h2 className="font-display text-xl font-semibold">
              Lançamentos do mês
              {rendimentosOnly ? <span> · Rendimentos</span> : null}
              {catAtiva ? <span> · {catAtiva}</span> : null}
              {' '}<span className="text-sm font-normal text-muted-foreground">({totalTodos})</span>
            </h2>
            <div className="mt-4 flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between">
              {chips.length > 0 ? (
                <div className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:pb-0" role="group" aria-label="Filtrar por categoria">
                  {chips.map(({ cat, i, count }) => {
                    const ativo = catAtiva === cat;
                    const Icon = CAT_LUCIDE[i];
                    return (
                      <button key={cat} type="button" aria-pressed={ativo}
                        onClick={() => { setRendimentosOnly(false); setCategoria(ativo ? null : cat); }}
                        className={cn('inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55',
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
                className="shrink-0 self-start rounded-xl border border-border bg-muted/30 p-0.5 lg:self-auto"
                aria-label="Filtrar lançamentos"
              >
                <ToggleGroupItem value="todos" className={toggleCls}>Todos <span className={toggleNum}>({totalTodos})</span></ToggleGroupItem>
                <ToggleGroupItem value="saidas" className={toggleCls}>Saídas <span className={toggleNum}>({totalSaidas})</span></ToggleGroupItem>
                <ToggleGroupItem value="entradas" className={toggleCls}>Entradas <span className={toggleNum}>({totalEntradas})</span></ToggleGroupItem>
              </ToggleGroup>
            </div>
            {rendimentosOnly ? (
              <div className="mt-3">
                <Button variant="outline" size="sm" onClick={() => setRendimentosOnly(false)}>
                  Rendimentos <X className="size-3.5" aria-label="Limpar filtro de rendimentos" />
                </Button>
              </div>
            ) : null}

            {lancamentosFiltrados.length === 0 && catAtiva ? (
              <div className="mt-4 flex flex-col items-start gap-3 py-6">
                <p className="text-sm text-muted-foreground">Nenhum lançamento nesta categoria{filtro !== 'todos' ? ' com este filtro' : ''}.</p>
                <Button variant="outline" size="sm" onClick={() => setCategoria(null)}><X className="size-4" /> Limpar filtro</Button>
              </div>
            ) : lancamentosFiltrados.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={Receipt}
                  title="Nenhum lançamento neste mês"
                  sub={`Adicione gastos, receitas e rendimentos de ${mesNome} para acompanhar sua evolução.`}
                />
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {lancamentosFiltrados.map(({ item, tipo }) => {
                  const isGasto = tipo === 'gastos';
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-3">
                      <CategoryIcon categoria={item.categoria} tipo={TIPO_UNICO[tipo]} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                          {item.origem === 'open_finance' ? (
                            <Landmark className="size-3.5 shrink-0 text-muted-foreground" aria-label="Importado do Open Finance" />
                          ) : null}
                          <span className="truncate">
                            {item.descricao || (isGasto ? item.categoria : tipo === 'receitas' ? 'Receita' : 'Rendimento')}
                          </span>
                          {tipo === 'rendimentos' ? (
                            <span className="shrink-0 rounded-full border border-success/40 px-2 py-px text-xs font-medium text-success">Rendimento</span>
                          ) : null}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {isGasto
                            ? (item.categoria ?? <span className="text-warning">Sem categoria</span>)
                            : tipo === 'receitas' ? 'Receita' : 'Rendimento'}
                          {item.semana ? ` · Semana ${item.semana}` : ''} · {dataCurtaLanc(item.data)}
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
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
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

      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <ArrowDownRight className="size-3.5" />
        Dados sincronizados automaticamente entre seus dispositivos.
      </p>
    </div>
  );
}
