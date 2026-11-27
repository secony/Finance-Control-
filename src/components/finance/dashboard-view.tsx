import { useMemo } from 'react';
import { ArrowDownLeft, ArrowDownRight, ArrowUpRight, Plus, Receipt, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type Lancamento, type MetaCategoria,
  type MetaNomeada, type MesId, type Recorrente, dataCurtaLanc, ordenarPorData,
} from '@/lib/finance/constants';
import { recorrentesPendentes } from '@/lib/finance/data';
import { analisarMes } from '@/lib/finance/insights';
import { computeMes, computeSaldos, fmtVal, getMeta, pct, saldoReferencia } from '@/lib/finance/logic';
import { catColor } from '@/lib/finance/theme';
import { Reveal } from '@/components/ui/reveal';
import { RecorrentesAviso } from './recorrentes-aviso';
import { PerguntaBar } from './pergunta-bar';
import { PendentesCategoria } from './pendentes-categoria';
import { ProgressBar } from './progress-bar';
import { CategoryIcon, StatIcon } from './category-icon';
import { RoscaCategorias, type FatiaRosca } from './rosca-categorias';
import { RitmoChart } from './ritmo-chart';
import { LeituraDoDia } from './leitura-do-dia';
import { ContasResumo } from './contas-resumo';
import { cn } from '@/lib/utils';

interface Props {
  uid: string;
  ano: number;
  data: AnoData;
  metas: Record<string, number>;
  metasNomeadas?: MetaNomeada[];
  metasCategorias?: MetaCategoria[];
  recorrentes: Recorrente[];
  ajustes: AjusteSaldo[];
  saldoInicial: number;
  onNovoLancamento: () => void;
  onVerMes: (m: MesId) => void;
  onConferirSaldo: () => void;
  onChanged: () => void;
  onVerContas?: () => void;
}

type Row = { item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' };
const TIPO_UNICO = { gastos: 'gasto', receitas: 'receita', rendimentos: 'rendimento' } as const;
const ROTULO_TIPO = { gastos: 'Sem categoria', receitas: 'Receita', rendimentos: 'Rendimento' } as const;
const MAX_FATIAS = 5;

export function DashboardView({
  uid, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onVerMes, onConferirSaldo, onChanged, onVerContas,
}: Props) {
  const now = new Date();
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const ref = saldoReferencia(saldos, saldoInicial, ano);
  const mesIdx = ref.mesIdx;
  const mesId = MESES_IDS[mesIdx];
  const mesNome = MESES_NOMES[mesIdx];
  const mesAnterior = mesIdx > 0 ? MESES_NOMES[mesIdx - 1] : 'dezembro';
  const c = computeMes(data, mesId);
  const saldoAtual = ref.valor;
  const saldoAnterior = mesIdx > 0 ? saldos[MESES_IDS[mesIdx - 1]] : saldoInicial;
  const deltaSaldo = saldoAtual - saldoAnterior;
  const meta = getMeta(metas, mesId);
  const bateuMeta = c.economiaReal >= meta;
  const diasNoMes = new Date(ano, mesIdx + 1, 0).getDate();
  const diasRestantes = Math.max(0, diasNoMes - now.getDate());
  const d = data[mesId];
  const vazio = c.totalGastos === 0 && c.totalEntradas === 0;

  const analise = useMemo(
    () => (ref.corrente && !vazio
      ? analisarMes({
          data, ano, mesIdx, hoje: new Date(), metas,
          metasCategorias: metasCategorias ?? [],
          pendentes: recorrentesPendentes(recorrentes, data, mesId),
        })
      : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, ano, mesIdx, metas, metasCategorias, recorrentes, ref.corrente, vazio],
  );

  const porCategoria = Object.entries(
    d.gastos.reduce<Record<string, number>>((acc, gasto) => {
      const categoria = gasto.categoria || 'Sem categoria';
      acc[categoria] = (acc[categoria] || 0) + gasto.valor;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const fatias: FatiaRosca[] = porCategoria.slice(0, MAX_FATIAS).map(([categoria, valor]) => ({
    categoria, valor, cor: catColor(categoria),
  }));
  const restoValor = porCategoria.slice(MAX_FATIAS).reduce((a, [, v]) => a + v, 0);
  if (restoValor > 0) fatias.push({ categoria: 'Demais categorias', valor: restoValor, cor: 'var(--muted-foreground)' });

  const ultimos: Row[] = ordenarPorData([
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ]).slice(0, 6);

  const comparacao = Math.abs(deltaSaldo) < 1
    ? `Praticamente estável em relação a ${mesAnterior}.`
    : `${deltaSaldo >= 0 ? 'Acima' : 'Abaixo'} de ${mesAnterior} em ${fmtVal(Math.abs(deltaSaldo))}.`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 pb-28 pt-2 lg:pb-10">
      <h1 className="sr-only">Início</h1>

      <Reveal>
        <section aria-label="Saldo">
          <div className="rounded-3xl bg-hero px-5 pb-16 pt-5 text-hero-foreground sm:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-sm font-medium text-hero-muted">{mesNome} de {ano}</p>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost" size="sm" onClick={onConferirSaldo} disabled={!ref.corrente}
                  className="text-hero-foreground hover:bg-white/10 hover:text-hero-foreground"
                >
                  <Scale className="size-4" /> Conferir saldo
                </Button>
                <Button
                  size="sm" onClick={onNovoLancamento}
                  className="hidden border-transparent bg-white/15 text-hero-foreground hover:bg-white/25 lg:inline-flex"
                >
                  <Plus className="size-4" /> Novo lançamento
                </Button>
              </div>
            </div>
            <p className="mt-8 text-sm text-hero-muted">{ref.rotulo}</p>
            <p className="num mt-1 text-4xl font-bold leading-none sm:text-5xl">{fmtVal(saldoAtual)}</p>
            <p className="num mt-3 flex items-center gap-1.5 text-sm font-medium">
              {deltaSaldo >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              {comparacao}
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
                <span className="block">Receitas <span className="num whitespace-nowrap">{fmtVal(c.totalReceita)}</span></span>
                <span className="block">
                  Rendimentos <span className="num whitespace-nowrap font-semibold text-success">+{fmtVal(c.totalRend)}</span>
                  {saldoAnterior > 0 && c.totalRend > 0 ? (
                    <span className="hidden sm:inline"> ({((c.totalRend / saldoAnterior) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)</span>
                  ) : null}
                </span>
              </p>
            </Card>

            <Card className="min-w-0 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <StatIcon icon={ArrowUpRight} color="var(--destructive)" className="size-8" />
                <span className="text-sm text-muted-foreground">Saídas</span>
              </div>
              <p className="num mt-3 truncate text-lg font-semibold text-destructive sm:text-xl">{fmtVal(c.totalGastos)}</p>
              {c.totalEntradas > 0 ? (
                <p className="mt-1 text-xs text-muted-foreground">{pct(c.totalGastos, c.totalEntradas)}% das entradas</p>
              ) : null}
            </Card>

            <Card className="col-span-2 min-w-0 rounded-2xl p-4 sm:col-span-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">Economia</span>
                {ref.corrente && bateuMeta ? <span className="text-xs font-semibold text-success">Meta batida</span> : null}
              </div>
              <p className={cn('num mt-2 truncate text-lg font-semibold sm:text-xl', c.economiaReal >= 0 ? 'text-success' : 'text-destructive')}>
                {c.economiaReal < 0 ? '−' : ''}{fmtVal(Math.abs(c.economiaReal))}
              </p>
              {ref.corrente ? (
                <>
                  <ProgressBar
                    pct={meta > 0 ? (c.economiaReal / meta) * 100 : 0}
                    color={bateuMeta ? 'var(--success)' : 'var(--warning)'}
                    className="mt-3 rounded-full" height="h-2"
                  />
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {bateuMeta
                      ? `${fmtVal(c.economiaReal - meta)} acima da meta de ${fmtVal(meta)}.`
                      : `Faltam ${fmtVal(meta - c.economiaReal)} para a meta de ${fmtVal(meta)}, com ${diasRestantes} ${diasRestantes === 1 ? 'dia restante' : 'dias restantes'}.`}
                    {c.totalEntradas > 0 && c.economiaReal > 0
                      ? ` Você poupou ${Math.round((c.economiaReal / c.totalEntradas) * 100)}% do que entrou.`
                      : ''}
                  </p>
                </>
              ) : null}
            </Card>
          </div>
        </section>
      </Reveal>

      <section className="finance-notices flex flex-col gap-3">
        <Reveal className="empty:hidden">
          <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data} recorrentes={recorrentes} onChanged={onChanged} />
        </Reveal>
        <Reveal className="empty:hidden" delay={60}>
          <PendentesCategoria data={data} onChanged={onChanged} />
        </Reveal>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          {vazio ? (
            <Reveal>
              <Card className="flex flex-col items-start gap-3 rounded-2xl p-5">
                <h2 className="font-display text-lg font-semibold">Sem movimentações em {mesNome}</h2>
                <p className="text-sm text-muted-foreground">Quando você registrar a primeira, o resumo e os gráficos aparecem aqui.</p>
                <Button size="sm" onClick={onNovoLancamento}><Plus className="size-4" /> Novo lançamento</Button>
              </Card>
            </Reveal>
          ) : null}

          {analise ? (
            <Reveal><LeituraDoDia analise={analise} /></Reveal>
          ) : null}

          {analise ? (
            <Reveal delay={60}>
              <Card className="rounded-2xl p-5">
                <h2 className="font-display text-lg font-semibold">Ritmo de gastos</h2>
                <p className="mb-3 mt-1 text-sm text-muted-foreground">
                  Gasto acumulado dia a dia{analise.mesAnteriorNome ? `, contra ${analise.mesAnteriorNome}` : ''}.
                </p>
                <RitmoChart analise={analise} />
              </Card>
            </Reveal>
          ) : null}

          <Reveal delay={80}>
            <Card className="rounded-2xl p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold">Últimas transações</h2>
                {ultimos.length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => onVerMes(mesId)}>
                    <Receipt className="size-4" /> Ver todas
                  </Button>
                ) : null}
              </div>
              {ultimos.length > 0 ? (
                <ul className="mt-2 divide-y divide-border">
                  {ultimos.map(({ item, tipo }) => {
                    const isGasto = tipo === 'gastos';
                    return (
                      <li key={item.id} className="flex items-center gap-3 py-3">
                        <CategoryIcon categoria={item.categoria} tipo={TIPO_UNICO[tipo]} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.descricao || item.categoria || 'Sem descrição'}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.categoria || ROTULO_TIPO[tipo]} · {dataCurtaLanc(item.data)}
                          </p>
                        </div>
                        <span className={cn('num shrink-0 text-sm font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                          {isGasto ? '−' : '+'}{fmtVal(item.valor)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Nenhuma transação registrada em {mesNome}.</p>
              )}
            </Card>
          </Reveal>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {fatias.length > 0 ? (
            <Reveal delay={40}>
              <Card className="rounded-2xl p-5">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="font-display text-lg font-semibold">Despesas por categoria</h2>
                  <Button variant="ghost" size="sm" onClick={() => onVerMes(mesId)}>Ver mês</Button>
                </div>
                <RoscaCategorias fatias={fatias} total={c.totalGastos} />
              </Card>
            </Reveal>
          ) : null}

          <Reveal delay={60}><ContasResumo uid={uid} onVer={onVerContas} /></Reveal>

          <Reveal delay={80}>
            <Card className="rounded-2xl p-5">
              <h2 className="font-display text-lg font-semibold">Perguntar às suas finanças</h2>
              <p className="mt-1 text-sm text-muted-foreground">Consulte seus lançamentos usando palavras comuns.</p>
              <div className="mt-4">
                <PerguntaBar data={data} recorrentes={recorrentes} metasNomeadas={metasNomeadas} metasCategorias={metasCategorias} />
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
