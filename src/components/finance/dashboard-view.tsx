import { ArrowUpRight, Plus, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { KpiCard } from './kpi-card';
import { ProgressBar } from './progress-bar';
import { EmptyState } from './empty-state';
import {
  MESES_IDS, MESES_NOMES, type AnoData, type Lancamento, type MesId,
} from '@/lib/finance/constants';
import { computeMes, computeSaldos, fmtVal, pct } from '@/lib/finance/logic';
import { catColor, catIcon } from '@/lib/finance/theme';
import { cn } from '@/lib/utils';

interface Props {
  data: AnoData;
  metas: Record<string, number>;
  saldoInicial: number;
  onNovoLancamento: () => void;
  onVerMes: (m: MesId) => void;
}

type Row = { item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' };

export function DashboardView({ data, metas, saldoInicial, onNovoLancamento, onVerMes }: Props) {
  const now = new Date();
  const mesIdx = now.getMonth();
  const mesId = MESES_IDS[mesIdx];
  const mesNome = MESES_NOMES[mesIdx];

  const c = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial);
  const saldoAtual = saldos[mesId];

  const meta = metas[mesId];
  const diasNoMes = new Date(now.getFullYear(), mesIdx + 1, 0).getDate();
  const diasRestantes = Math.max(0, diasNoMes - now.getDate());

  const d = data[mesId];
  const vazio = c.totalGastos === 0 && c.totalEntradas === 0;

  const topCats = Object.entries(
    d.gastos.reduce<Record<string, number>>((acc, g) => {
      const k = g.categoria || 'Outros';
      acc[k] = (acc[k] || 0) + g.valor;
      return acc;
    }, {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const ultimos: Row[] = [
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ]
    .sort((a, b) => (a.item.created_at < b.item.created_at ? 1 : -1))
    .slice(0, 4);

  return (
    <div className="flex flex-col gap-10 pb-24 lg:pb-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Início</p>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {mesNome} <span className="num text-muted-foreground">{now.getFullYear()}</span>
          </h1>
        </div>
        <Button className="hidden lg:inline-flex" onClick={onNovoLancamento}>
          <Plus className="size-4" /> Novo Lançamento
        </Button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Saldo Atual" value={fmtVal(saldoAtual)} tone={saldoAtual >= 0 ? 'accent' : 'danger'} />
        <KpiCard label="Gastos do Mês" value={fmtVal(c.totalGastos)} tone="danger" />
        <KpiCard
          label="Economia do Mês"
          value={fmtVal(c.economiaReal)}
          tone={c.economiaReal >= 0 ? 'success' : 'danger'}
        />
      </section>

      {vazio ? (
        <EmptyState
          icon={Wallet}
          title={`Nada lançado em ${mesNome} ainda`}
          sub="Comece registrando seu primeiro gasto do mês para acompanhar sua evolução."
        />
      ) : (
        <>
          {meta != null && meta > 0 ? (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-sm font-bold">Meta do mês</p>
                <p className="text-xs text-muted-foreground">
                  {diasRestantes} {diasRestantes === 1 ? 'dia restante' : 'dias restantes'}
                </p>
              </div>
              <Card className="flex flex-col gap-3 p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="num text-2xl font-bold">{fmtVal(c.totalGastos)}</span>
                  <span className="num text-sm text-muted-foreground">de {fmtVal(meta)}</span>
                </div>
                <ProgressBar
                  pct={pct(c.totalGastos, meta)}
                  height="h-3"
                  color={c.totalGastos > meta ? 'var(--destructive)' : 'var(--primary)'}
                />
                <p className="text-xs text-muted-foreground">
                  {c.totalGastos > meta
                    ? `Você ultrapassou a meta em ${fmtVal(c.totalGastos - meta)}.`
                    : `Restam ${fmtVal(meta - c.totalGastos)} da meta.`}
                </p>
              </Card>
            </section>
          ) : null}

          {topCats.length > 0 ? (
            <section className="flex flex-col gap-4">
              <p className="font-display text-sm font-bold">Principais categorias</p>
              <div className="flex flex-col gap-3">
                {topCats.map(([cat, valor]) => {
                  const Icon = catIcon(cat);
                  const color = catColor(cat);
                  return (
                    <Card key={cat} className="flex items-center gap-4 p-4">
                      <span
                        className="grid size-10 shrink-0 place-items-center rounded-xl"
                        style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex items-baseline justify-between gap-3">
                          <span className="truncate text-sm font-medium">{cat}</span>
                          <span className="num shrink-0 text-sm font-semibold">{fmtVal(valor)}</span>
                        </div>
                        <ProgressBar pct={pct(valor, c.totalGastos)} color={color} height="h-1.5" />
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ) : null}

          {ultimos.length > 0 ? (
            <section className="flex flex-col gap-4">
              <p className="font-display text-sm font-bold">Últimos lançamentos</p>
              <div className="flex flex-col gap-2">
                {ultimos.map(({ item, tipo }) => {
                  const isGasto = tipo === 'gastos';
                  const Icon = isGasto ? catIcon(item.categoria) : tipo === 'receitas' ? ArrowUpRight : TrendingUp;
                  const color = isGasto ? catColor(item.categoria) : 'var(--success)';
                  return (
                    <Card key={item.id} className="flex items-center gap-3 p-3">
                      <span
                        className="grid size-9 shrink-0 place-items-center rounded-xl"
                        style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
                      >
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {item.descricao || (isGasto ? item.categoria : tipo === 'receitas' ? 'Receita' : 'Rendimento')}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {isGasto ? item.categoria : tipo === 'receitas' ? 'Receita' : 'Rendimento'}
                          {item.semana ? ` · Semana ${item.semana}` : ''}
                        </p>
                      </div>
                      <span className={cn('num shrink-0 text-sm font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                        {isGasto ? '−' : '+'}{fmtVal(item.valor)}
                      </span>
                    </Card>
                  );
                })}
              </div>
              <Button variant="ghost" className="self-start text-primary" onClick={() => onVerMes(mesId)}>
                <Receipt className="size-4" /> Ver mês completo
              </Button>
            </section>
          ) : null}
        </>
      )}

      <Button
        size="icon"
        aria-label="Novo lançamento"
        onClick={onNovoLancamento}
        className="fixed bottom-6 right-6 z-40 size-14 rounded-2xl shadow-lg lg:hidden"
      >
        <Plus className="size-6" />
      </Button>
    </div>
  );
}
