import { ArrowDownRight, ArrowRight, ArrowUpRight, Download, Wallet } from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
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
  const saldoAtualMostrado = ultimo ? saldos[ultimo] : saldoInicial;

  const totalEntradasAnual = computedAll.reduce((a, c) => a + c.totalEntradas, 0);
  const totalReceitasAnual = computedAll.reduce((a, c) => a + c.totalReceita, 0);
  const totalRendimentosAnual = computedAll.reduce((a, c) => a + c.totalRend, 0);
  const totalGastosAnual = computedAll.reduce((a, c) => a + c.totalGastos, 0);
  const totalEconomiaAnual = computedAll.reduce((a, c) => a + c.economiaReal, 0);
  const saldoAtualAnual = saldoInicial + totalEconomiaAnual;
  const percEco = pct(totalEconomiaAnual, totalEntradasAnual);
  const mesesAtivos = computedAll.filter((c) => c.totalEntradas > 0).length;

  const catTotals = CATS_VIEW.map((cat) =>
    computedAll.reduce((a, c) => a + (c.catWeeks[cat] || [0, 0, 0, 0]).reduce((x, y) => x + y, 0), 0));
  const maxCat = Math.max(...catTotals, 1);
  const totalGeral = catTotals.reduce((a, b) => a + b, 0);

  const chartData = MESES_IDS.map((id, i) => ({
    mes: MESES_NOMES[i].substring(0, 3),
    saldo: saldos[id],
  }));

  const rowsDef = [
    { label: 'Receita Total', key: 'totalReceita', cls: '' },
    { label: 'Rendimentos', key: 'totalRend', cls: 'text-success' },
    { label: 'Total Entradas', key: 'totalEntradas', cls: 'text-success' },
    { label: 'Total Gastos', key: 'totalGastos', cls: 'text-destructive' },
    { label: 'Economia Real', key: 'economiaReal', cls: 'text-success' },
  ] as const;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 pb-28 pt-2 lg:pb-10">
      <Reveal>
        <header className="border-b border-border pb-8">
          <div className="flex items-center justify-between gap-4">
            <p className="font-display text-sm font-medium text-muted-foreground">Balanço de {ano}</p>
            <Button variant="ghost" size="sm" onClick={() => exportarCSVAnual(data, ano)}>
              <Download className="size-4" /> CSV anual
            </Button>
          </div>
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.55fr)] lg:items-end">
            <div>
              <p className="text-sm text-muted-foreground">Saldo consolidado</p>
              <h1 className="num mt-2 text-4xl font-bold leading-none sm:text-5xl lg:text-[3.25rem]">{fmtVal(saldoAtualMostrado)}</h1>
            </div>
            <div className="border-l-2 border-border pl-4">
              <p className={cn('num flex items-center gap-2 text-sm font-semibold', totalEconomiaAnual >= 0 ? 'text-success' : 'text-destructive')}>
                {totalEconomiaAnual >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {totalEconomiaAnual >= 0 ? 'Avanço' : 'Recuo'} de {fmtVal(Math.abs(totalEconomiaAnual))} no ano
              </p>
              <p className="mt-2 text-sm text-muted-foreground">Partindo de {fmtVal(saldoInicial)} · {mesesAtivos} {mesesAtivos === 1 ? 'mês ativo' : 'meses ativos'}.</p>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-3 border-y border-border py-4">
            <div className="min-w-0 pr-3 sm:pr-6">
              <p className="text-xs text-muted-foreground">Entradas</p>
              <p className="num mt-1 truncate text-base font-semibold text-success sm:text-xl">{fmtVal(totalEntradasAnual)}</p>
              <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Receitas {fmtVal(totalReceitasAnual)} · Rendimentos {fmtVal(totalRendimentosAnual)}</p>
            </div>
            <div className="min-w-0 border-x border-border px-3 sm:px-6">
              <p className="text-xs text-muted-foreground">Saídas</p>
              <p className="num mt-1 truncate text-base font-semibold text-destructive sm:text-xl">{fmtVal(totalGastosAnual)}</p>
              <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Média de {fmtVal(totalGastosAnual / Math.max(1, mesesAtivos))} por mês</p>
            </div>
            <div className="min-w-0 pl-3 sm:pl-6">
              <p className="text-xs text-muted-foreground">Economia</p>
              <p className={cn('num mt-1 truncate text-base font-semibold sm:text-xl', totalEconomiaAnual >= 0 ? 'text-success' : 'text-destructive')}>{fmtVal(totalEconomiaAnual)}</p>
              <p className="mt-1 hidden text-xs text-muted-foreground sm:block">{percEco}% das entradas</p>
            </div>
          </div>
        </header>
      </Reveal>

      <div className="grid grid-cols-1 gap-12 xl:grid-cols-[1.35fr_0.65fr]">
        <Reveal className="min-w-0">
        <section className="min-w-0 border-t border-border pt-5">
          <h2 className="font-display text-xl font-semibold">Evolução do saldo</h2>
          <p className="mt-1 text-sm text-muted-foreground">Saldo acumulado ao fim de cada mês.</p>
          <div className="mt-5 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" tickLine={false} axisLine={false}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={64}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickFormatter={(v: number) => 'R$' + Math.round(v / 1000) + 'k'} />
                <Tooltip
                  cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.35 }}
                  contentStyle={{
                    background: 'var(--popover)', border: '1px solid var(--border)',
                    borderRadius: 6, color: 'var(--popover-foreground)', fontSize: 12,
                  }}
                  formatter={(v: number) => [fmtVal(v), 'Saldo']}
                />
                <Line type="monotone" dataKey="saldo" stroke="var(--foreground)" strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--background)', stroke: 'var(--foreground)', strokeWidth: 2 }}
                  activeDot={{ r: 5, fill: 'var(--success)', stroke: 'var(--background)', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        </Reveal>

        <Reveal className="min-w-0" delay={60}>
        <section className="min-w-0 border-t border-border pt-5">
          <h2 className="font-display text-xl font-semibold">Gastos por categoria</h2>
          <p className="mt-1 text-sm text-muted-foreground">Distribuição acumulada no ano.</p>
          <div className="mt-5 flex flex-col gap-4">
            {CATS_VIEW.map((cat, i) => {
              const total = catTotals[i];
              const percOfTotal = totalGeral > 0 ? ((total / totalGeral) * 100).toFixed(1) : '0';
              return (
                <div key={cat} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{cat}</span>
                    <span className="num shrink-0 text-muted-foreground">{total > 0 ? `${fmtVal(total)} · ${percOfTotal}%` : '—'}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-sm bg-muted">
                    <div className="h-full rounded-sm" style={{ width: `${(total / maxCat) * 100}%`, backgroundColor: CAT_VARS[i] }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        </Reveal>
      </div>

      {/* Tabela detalhada — desktop */}
      <Reveal className="hidden lg:block">
      <div>
        <h2 className="font-display text-xl font-semibold">Detalhamento mensal</h2>
        <div className="mt-5 overflow-x-auto border-y border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>—</TableHead>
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
                        <span className="size-2 shrink-0 rounded-full" style={{ background: CAT_VARS[i] }} />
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
      </div>
      </Reveal>

      {/* Resumo por mês — mobile */}
      <Reveal className="lg:hidden">
      <div>
        <h2 className="font-display text-xl font-semibold">Resumo por mês</h2>
        <div className="mt-5 divide-y divide-border border-y border-border">
          {MESES_IDS.map((id, i) => {
            const c = computedAll[i];
            if (c.totalEntradas === 0 && c.totalGastos === 0) return null;
            const bateuMeta = c.economiaReal >= getMeta(metas, id);
            return (
              <div key={id} role="button" tabIndex={0} onClick={() => onGoToMes(id)}
                onKeyDown={(e) => { if (e.key === 'Enter') onGoToMes(id); }}
                className="cursor-pointer py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-base font-semibold">{MESES_NOMES[i]}</span>
                  <span className="flex items-center gap-2 num text-sm font-semibold">{fmtVal(saldos[id])}<ArrowRight className="size-4 text-muted-foreground" /></span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <span><span className="block text-muted-foreground">Entradas</span><span className="num mt-1 block text-success">{fmtVal(c.totalEntradas)}</span></span>
                  <span><span className="block text-muted-foreground">Saídas</span><span className="num mt-1 block text-destructive">{fmtVal(c.totalGastos)}</span></span>
                  <span><span className="block text-muted-foreground">Economia</span><span className={cn('num mt-1 block', bateuMeta ? 'text-success' : 'text-destructive')}>{fmtVal(c.economiaReal)}</span></span>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{bateuMeta ? 'Meta alcançada' : `Meta de ${fmtVal(getMeta(metas, id))}`}</p>
              </div>
            );
          })}
          {computedAll.every((c) => c.totalEntradas === 0 && c.totalGastos === 0) ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Wallet className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nenhum mês com lançamentos em {ano}.</p>
            </div>
          ) : null}
        </div>
      </div>
      </Reveal>
    </div>
  );
}
