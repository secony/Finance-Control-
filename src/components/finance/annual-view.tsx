import { ArrowDownLeft, ArrowDownRight, ArrowRight, ArrowUpRight, Download, Wallet } from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Reveal } from '@/components/ui/reveal';
import {
  CATS_VIEW, MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type MesId,
} from '@/lib/finance/constants';
import { computeMes, computeSaldos, fmt, fmtVal, getMeta, pct } from '@/lib/finance/logic';
import { CAT_VARS } from '@/lib/finance/theme';
import { exportarCSVAnual } from '@/lib/finance/export';
import { cn } from '@/lib/utils';
import { SectionCard } from './section-card';
import { StatIcon } from './category-icon';
import { RoscaCategorias, type FatiaRosca } from './rosca-categorias';
import { FluxoMensalChart } from './fluxo-mensal-chart';

interface Props {
  data: AnoData;
  metas: Record<string, number>;
  saldoInicial: number;
  ajustes: AjusteSaldo[];
  ano: number;
  onGoToMes: (mes: MesId) => void;
}

export function AnnualView({ data, metas, saldoInicial, ajustes, ano, onGoToMes }: Props) {
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const computedAll = MESES_IDS.map((id) => computeMes(data, id));
  const ultimo = [...MESES_IDS].reverse().find((id) => {
    const c = computeMes(data, id); return c.totalEntradas > 0 || c.totalGastos > 0;
  });
  const ultimoIdx = ultimo ? MESES_IDS.indexOf(ultimo) : -1;
  const saldoAtualMostrado = ultimo ? saldos[ultimo] : saldoInicial;

  const totalEntradasAnual = computedAll.reduce((a, c) => a + c.totalEntradas, 0);
  const totalReceitasAnual = computedAll.reduce((a, c) => a + c.totalReceita, 0);
  const totalRendimentosAnual = computedAll.reduce((a, c) => a + c.totalRend, 0);
  const totalGastosAnual = computedAll.reduce((a, c) => a + c.totalGastos, 0);
  const totalEconomiaAnual = computedAll.reduce((a, c) => a + c.economiaReal, 0);
  const percEco = pct(totalEconomiaAnual, totalEntradasAnual);
  const mesesAtivos = computedAll.filter((c) => c.totalEntradas > 0).length;

  const catTotals = CATS_VIEW.map((cat) =>
    computedAll.reduce((a, c) => a + (c.catWeeks[cat] || [0, 0, 0, 0]).reduce((x, y) => x + y, 0), 0));
  const totalGeral = catTotals.reduce((a, b) => a + b, 0);
  const fatias: FatiaRosca[] = CATS_VIEW
    .map((cat, i) => ({ categoria: cat, valor: catTotals[i], cor: CAT_VARS[i] }))
    .filter((f) => f.valor > 0)
    .sort((a, b) => b.valor - a.valor);

  // Só até o último mês com dados: meses futuros não têm saldo "real" para mostrar.
  const mesesComSerie = MESES_IDS.slice(0, ultimoIdx + 1);
  const chartData = mesesComSerie.map((id) => ({ mes: MESES_NOMES[MESES_IDS.indexOf(id)].substring(0, 3), saldo: saldos[id] }));
  const fluxoData = mesesComSerie.map((id, i) => ({
    mes: MESES_NOMES[i].substring(0, 3),
    entradas: computedAll[i].totalEntradas,
    saidas: computedAll[i].totalGastos,
  }));

  const rowsDef = [
    { label: 'Receita Total', key: 'totalReceita', cls: '' },
    { label: 'Rendimentos', key: 'totalRend', cls: 'text-success' },
    { label: 'Total Entradas', key: 'totalEntradas', cls: 'text-success' },
    { label: 'Total Gastos', key: 'totalGastos', cls: 'text-destructive' },
    { label: 'Economia Real', key: 'economiaReal', cls: 'text-success' },
  ] as const;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-28 pt-2 lg:pb-10">
      <h1 className="sr-only">Resumo anual de {ano}</h1>

      <Reveal>
        <section aria-label="Balanço do ano">
          <div className="rounded-3xl bg-hero px-5 pb-16 pt-5 text-hero-foreground sm:px-8">
            <div className="flex items-center justify-between gap-4">
              <p className="font-display text-sm font-medium text-hero-muted">Balanço de {ano}</p>
              <Button variant="ghost" size="sm" onClick={() => exportarCSVAnual(data, ano)}
                className="text-hero-foreground hover:bg-white/10 hover:text-hero-foreground">
                <Download className="size-4" /> CSV anual
              </Button>
            </div>
            <p className="mt-8 text-sm text-hero-muted">Saldo consolidado</p>
            <p className="num mt-1 text-4xl font-bold leading-none sm:text-5xl">{fmtVal(saldoAtualMostrado)}</p>
            <p className="num mt-3 flex flex-wrap items-center gap-x-2 text-sm font-medium">
              <span className="flex items-center gap-1.5">
                {totalEconomiaAnual >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {totalEconomiaAnual >= 0 ? 'Avanço' : 'Recuo'} de {fmtVal(Math.abs(totalEconomiaAnual))} no ano
              </span>
              <span className="font-normal text-hero-muted">
                · partindo de {fmtVal(saldoInicial)} · {mesesAtivos} {mesesAtivos === 1 ? 'mês ativo' : 'meses ativos'}
              </span>
            </p>
          </div>

          <div className="-mt-10 grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 sm:px-6">
            <Card className="min-w-0 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <StatIcon icon={ArrowDownLeft} color="var(--success)" className="size-8" />
                <span className="text-sm text-muted-foreground">Entradas</span>
              </div>
              <p className="num mt-3 truncate text-lg font-semibold text-success sm:text-xl">{fmtVal(totalEntradasAnual)}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                <span className="block">Receitas <span className="num whitespace-nowrap">{fmtVal(totalReceitasAnual)}</span></span>
                <span className="block">Rendimentos <span className="num whitespace-nowrap">{fmtVal(totalRendimentosAnual)}</span></span>
              </p>
            </Card>
            <Card className="min-w-0 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <StatIcon icon={ArrowUpRight} color="var(--destructive)" className="size-8" />
                <span className="text-sm text-muted-foreground">Saídas</span>
              </div>
              <p className="num mt-3 truncate text-lg font-semibold text-destructive sm:text-xl">{fmtVal(totalGastosAnual)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Média de {fmtVal(totalGastosAnual / Math.max(1, mesesAtivos))} por mês</p>
            </Card>
            <Card className="col-span-2 min-w-0 rounded-2xl p-4 sm:col-span-1">
              <span className="text-sm text-muted-foreground">Economia</span>
              <p className={cn('num mt-2 truncate text-lg font-semibold sm:text-xl', totalEconomiaAnual >= 0 ? 'text-success' : 'text-destructive')}>
                {totalEconomiaAnual < 0 ? '−' : ''}{fmtVal(Math.abs(totalEconomiaAnual))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{percEco}% das entradas</p>
            </Card>
          </div>
        </section>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Reveal className="min-w-0">
          <SectionCard title="Entradas e saídas" description="Comparativo mês a mês.">
            {fluxoData.length ? <FluxoMensalChart dados={fluxoData} /> : (
              <p className="text-sm text-muted-foreground">Nenhum mês com lançamentos em {ano}.</p>
            )}
          </SectionCard>
        </Reveal>

        <Reveal className="min-w-0" delay={60}>
          <SectionCard title="Evolução do saldo" description="Saldo acumulado ao fim de cada mês.">
            {chartData.length ? (
              <div role="img" aria-label={`Saldo ao fim de ${MESES_NOMES[ultimoIdx]}: ${fmtVal(saldoAtualMostrado)}.`}>
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={chartData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="mes" tickLine={false} axisLine={false}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                    <YAxis tickLine={false} axisLine={false} width={58}
                      tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                      tickFormatter={(v: number) => (Math.abs(v) >= 1000 ? 'R$' + (v / 1000).toFixed(1).replace('.', ',') + 'k' : 'R$' + Math.round(v))} />
                    <Tooltip
                      cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.35 }}
                      contentStyle={{
                        background: 'var(--popover)', border: '1px solid var(--border)',
                        borderRadius: 10, color: 'var(--popover-foreground)', fontSize: 12,
                      }}
                      formatter={(v: number) => [fmtVal(v), 'Saldo']}
                    />
                    <Line type="monotone" dataKey="saldo" stroke="var(--primary)" strokeWidth={2.5}
                      dot={{ r: 3, fill: 'var(--card)', stroke: 'var(--primary)', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: 'var(--primary)', stroke: 'var(--card)', strokeWidth: 2 }}
                      isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Nenhum mês com lançamentos em {ano}.</p>
            )}
          </SectionCard>
        </Reveal>
      </div>

      <Reveal className="min-w-0">
        <SectionCard title="Gastos por categoria" description="Distribuição acumulada no ano.">
          {fatias.length ? <RoscaCategorias fatias={fatias} total={totalGeral} /> : (
            <p className="text-sm text-muted-foreground">Nenhum gasto registrado em {ano}.</p>
          )}
        </SectionCard>
      </Reveal>

      {/* Tabela detalhada — desktop */}
      <Reveal className="hidden lg:block">
        <SectionCard title="Detalhamento mensal">
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><span className="sr-only">Linha</span></TableHead>
                  {MESES_NOMES.map((m) => (
                    <TableHead key={m} className="text-right">{m.substring(0, 3)}</TableHead>
                  ))}
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rowsDef.map((r) => {
                  const vals = computedAll.map((c) => c[r.key]);
                  const tot = r.key === 'economiaReal' ? totalEconomiaAnual : vals.reduce((a, b) => a + b, 0);
                  return (
                    <TableRow key={r.label}>
                      <TableCell className="whitespace-nowrap font-medium">{r.label}</TableCell>
                      {vals.map((v, i) => (
                        <TableCell key={i} className={cn('num text-right text-xs', v !== 0 ? r.cls : 'text-muted-foreground')}>
                          {fmt(v)}
                        </TableCell>
                      ))}
                      <TableCell className={cn('num text-right text-xs font-semibold', r.cls)}>{fmtVal(tot)}</TableCell>
                    </TableRow>
                  );
                })}
                <TableRow className="bg-muted/30">
                  <TableCell className="whitespace-nowrap font-semibold">Saldo Acumulado</TableCell>
                  {MESES_IDS.map((id) => (
                    <TableCell key={id} className="num text-right text-xs font-semibold">{fmtVal(saldos[id])}</TableCell>
                  ))}
                  <TableCell className="text-right">—</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell colSpan={MESES_IDS.length + 2}
                    className="bg-muted/40 text-xs font-semibold text-muted-foreground">
                    Gastos por Categoria
                  </TableCell>
                </TableRow>
                {CATS_VIEW.map((cat, i) => {
                  const vals = computedAll.map((c) => (c.catWeeks[cat] || [0, 0, 0, 0]).reduce((a, b) => a + b, 0));
                  const tot = vals.reduce((a, b) => a + b, 0);
                  return (
                    <TableRow key={cat}>
                      <TableCell className="whitespace-nowrap">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: CAT_VARS[i] }} />
                          {cat}
                        </span>
                      </TableCell>
                      {vals.map((v, j) => (
                        <TableCell key={j} className={cn('num text-right text-xs', v > 0 ? '' : 'text-muted-foreground')}>{fmt(v)}</TableCell>
                      ))}
                      <TableCell className="num text-right text-xs font-semibold">{fmt(tot)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </SectionCard>
      </Reveal>

      {/* Resumo por mês — celular */}
      <Reveal className="lg:hidden">
        <section aria-label="Resumo por mês" className="flex flex-col gap-3">
          <h2 className="font-display text-xl font-semibold">Resumo por mês</h2>
          {MESES_IDS.map((id, i) => {
            const c = computedAll[i];
            if (c.totalEntradas === 0 && c.totalGastos === 0) return null;
            const bateuMeta = c.economiaReal >= getMeta(metas, id);
            return (
              <button key={id} type="button" onClick={() => onGoToMes(id)}
                className="w-full rounded-2xl border border-border bg-card p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-base font-semibold">{MESES_NOMES[i]}</span>
                  <span className="num flex items-center gap-2 text-sm font-semibold">{fmtVal(saldos[id])}<ArrowRight className="size-4 text-muted-foreground" /></span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <span><span className="block text-muted-foreground">Entradas</span><span className="num mt-1 block text-success">{fmtVal(c.totalEntradas)}</span></span>
                  <span><span className="block text-muted-foreground">Saídas</span><span className="num mt-1 block text-destructive">{fmtVal(c.totalGastos)}</span></span>
                  <span><span className="block text-muted-foreground">Economia</span><span className={cn('num mt-1 block', bateuMeta ? 'text-success' : 'text-destructive')}>{fmtVal(c.economiaReal)}</span></span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{bateuMeta ? 'Meta alcançada' : `Meta de ${fmtVal(getMeta(metas, id))}`}</p>
              </button>
            );
          })}
          {computedAll.every((c) => c.totalEntradas === 0 && c.totalGastos === 0) ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card py-10 text-center">
              <Wallet className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nenhum mês com lançamentos em {ano}.</p>
            </div>
          ) : null}
        </section>
      </Reveal>
    </div>
  );
}
