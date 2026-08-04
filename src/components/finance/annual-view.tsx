import { Download, Wallet } from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { KpiCard } from './kpi-card';
import { Reveal } from '@/components/ui/reveal';
import { ProgressBar } from './progress-bar';
import {
  CATS, MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type MesId,
} from '@/lib/finance/constants';
import { computeMes, computeSaldos, fmt, fmtVal, getMeta, pct } from '@/lib/finance/logic';
import { CAT_LUCIDE, CAT_VARS } from '@/lib/finance/theme';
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
  const totalGastosAnual = computedAll.reduce((a, c) => a + c.totalGastos, 0);
  const totalEconomiaAnual = computedAll.reduce((a, c) => a + c.economiaReal, 0);
  const saldoAtualAnual = saldoInicial + totalEconomiaAnual;
  const percEco = pct(totalEconomiaAnual, totalEntradasAnual);
  const mesesAtivos = computedAll.filter((c) => c.totalEntradas > 0).length;

  const catTotals = CATS.map((cat) =>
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
    <div className="animate-in fade-in slide-in-from-bottom-2 flex flex-col gap-6 duration-300">
      <header className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Resumo Anual {ano}</h1>
        <p className="text-sm text-muted-foreground">
          Visão consolidada de todos os meses · saldo atual{' '}
          <strong className="num text-primary">{fmtVal(saldoAtualMostrado)}</strong>
        </p>
      </header>

      <div>
        <Button variant="outline" size="sm" onClick={() => exportarCSVAnual(data, ano)}>
          <Download className="size-4" /> CSV Anual completo
        </Button>
      </div>

      <Reveal>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Entradas" value={fmtVal(totalEntradasAnual)} tone="success" sub="Ano até agora" />
        <KpiCard
          label="Total Gastos" value={fmtVal(totalGastosAnual)} tone="danger"
          sub={`Média ${fmtVal(totalGastosAnual / Math.max(1, mesesAtivos))}/mês`}
        />
        <KpiCard
          label="Economia Real" value={fmtVal(totalEconomiaAnual)} tone="success"
          badge={{ text: `${percEco}% da receita`, tone: percEco >= 40 ? 'success' : 'danger' }}
        />
        <KpiCard label="Saldo Atual" value={fmtVal(saldoAtualAnual)} tone="accent" sub={`Partindo de ${fmtVal(saldoInicial)}`} />
      </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Reveal className="min-w-0">
        <Card className="min-w-0 p-4">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Saldo Acumulado — Evolução Mensal
          </p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradSaldo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" tickLine={false} axisLine={false}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={64}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickFormatter={(v: number) => 'R$' + Math.round(v / 1000) + 'k'} />
                <Tooltip
                  cursor={{ stroke: 'var(--primary)', strokeOpacity: 0.35 }}
                  contentStyle={{
                    background: 'var(--popover)', border: '1px solid var(--border)',
                    borderRadius: 10, color: 'var(--popover-foreground)', fontSize: 12,
                  }}
                  formatter={(v: number) => [fmtVal(v), 'Saldo']}
                />
                <Area type="monotone" dataKey="saldo" stroke="var(--primary)" strokeWidth={2.5}
                  fill="url(#gradSaldo)" dot={{ r: 3, fill: 'var(--primary)', strokeWidth: 0 }}
                  activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        </Reveal>

        <Reveal className="min-w-0" delay={60}>
        <Card className="min-w-0 p-4">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Gastos por Categoria — Acumulado Anual
          </p>
          <div className="flex flex-col gap-3.5">
            {CATS.map((cat, i) => {
              const total = catTotals[i];
              const Icon = CAT_LUCIDE[i];
              const percOfTotal = totalGeral > 0 ? ((total / totalGeral) * 100).toFixed(1) : '0';
              return (
                <div key={cat} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-7 shrink-0 place-items-center rounded-lg"
                        style={{ background: `color-mix(in oklab, ${CAT_VARS[i]} 18%, transparent)`, color: CAT_VARS[i] }}>
                        <Icon className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{cat}</p>
                        <p className="text-[11px] text-muted-foreground">{percOfTotal}% dos gastos totais</p>
                      </div>
                    </div>
                    <span className="num shrink-0 text-sm font-semibold"
                      style={{ color: total > 0 ? CAT_VARS[i] : 'var(--muted-foreground)' }}>
                      {total > 0 ? fmtVal(total) : '—'}
                    </span>
                  </div>
                  <ProgressBar pct={(total / maxCat) * 100} color={CAT_VARS[i]} height="h-1.5" />
                </div>
              );
            })}
          </div>
        </Card>
        </Reveal>
      </div>

      {/* Tabela detalhada — desktop */}
      <Reveal className="hidden lg:block">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Tabela Mensal Detalhada
        </p>
        <Card className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>—</TableHead>
                {MESES_NOMES.map((m) => (
                  <TableHead key={m} className="text-right">{m.substring(0, 3).toUpperCase()}</TableHead>
                ))}
                <TableHead className="text-right text-primary">TOTAL</TableHead>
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
              <TableRow className="bg-primary/5">
                <TableCell className="whitespace-nowrap font-semibold">Saldo Acumulado</TableCell>
                {MESES_IDS.map((id) => (
                  <TableCell key={id} className="num text-right text-xs font-semibold text-primary">{fmtVal(saldos[id])}</TableCell>
                ))}
                <TableCell className="text-right text-primary">—</TableCell>
              </TableRow>
              <TableRow>
                <TableCell colSpan={MESES_IDS.length + 2}
                  className="bg-muted/40 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Gastos por Categoria
                </TableCell>
              </TableRow>
              {CATS.map((cat, i) => {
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
        </Card>
      </div>
      </Reveal>

      {/* Cards por mês — mobile */}
      <Reveal className="lg:hidden">
      <div>
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Resumo por Mês</p>
        <div className="flex flex-col gap-2.5">
          {MESES_IDS.map((id, i) => {
            const c = computedAll[i];
            if (c.totalEntradas === 0 && c.totalGastos === 0) return null;
            const bateuMeta = c.economiaReal >= getMeta(metas, id);
            return (
              <Card key={id} role="button" tabIndex={0} onClick={() => onGoToMes(id)}
                onKeyDown={(e) => { if (e.key === 'Enter') onGoToMes(id); }}
                className="cursor-pointer p-4 transition-colors hover:border-primary/50">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="font-display text-sm font-bold">{MESES_NOMES[i]}</span>
                  <span className="num text-sm font-bold text-primary">{fmtVal(saldos[id])}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-muted p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Entradas</p>
                    <p className="num text-sm font-bold text-success">{fmtVal(c.totalEntradas)}</p>
                  </div>
                  <div className="rounded-lg bg-muted p-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Gastos</p>
                    <p className="num text-sm font-bold text-destructive">{fmtVal(c.totalGastos)}</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Economia</span>
                  <div className="flex items-center gap-2">
                    <span className={cn('num text-sm font-semibold', bateuMeta ? 'text-success' : 'text-destructive')}>
                      {fmtVal(c.economiaReal)}
                    </span>
                    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold',
                      bateuMeta ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive')}>
                      {bateuMeta ? '✓ meta' : 'meta: ' + fmtVal(getMeta(metas, id))}
                    </span>
                  </div>
                </div>
              </Card>
            );
          })}
          {computedAll.every((c) => c.totalEntradas === 0 && c.totalGastos === 0) ? (
            <Card className="flex flex-col items-center gap-2 p-8 text-center">
              <Wallet className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nenhum mês com lançamentos em {ano}.</p>
            </Card>
          ) : null}
        </div>
      </div>
      </Reveal>
    </div>
  );
}
