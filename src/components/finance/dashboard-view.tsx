import { ArrowDownRight, ArrowRight, ArrowUpRight, Plus, Receipt, Scale } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type Lancamento, type MetaCategoria,
  type MetaNomeada, type MesId, type Recorrente, dataCurtaLanc, ordenarPorData,
} from '@/lib/finance/constants';
import { computeMes, computeSaldos, fmtVal, getMeta, pct, saldoReferencia } from '@/lib/finance/logic';
import { catColor } from '@/lib/finance/theme';
import { Reveal } from '@/components/ui/reveal';
import { RecorrentesAviso } from './recorrentes-aviso';
import { PerguntaBar } from './pergunta-bar';
import { PendentesCategoria } from './pendentes-categoria';
import { cn } from '@/lib/utils';
import { FloatingAddButton } from './floating-add-button';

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
}

type Row = { item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' };

function dataCurta(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}

export function DashboardView({
  uid, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onVerMes, onConferirSaldo, onChanged,
}: Props) {
  const now = new Date();
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const ref = saldoReferencia(saldos, saldoInicial, ano);
  const mesIdx = ref.mesIdx;
  const mesId = MESES_IDS[mesIdx];
  const mesNome = MESES_NOMES[mesIdx];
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

  const categorias = Object.entries(
    d.gastos.reduce<Record<string, number>>((acc, gasto) => {
      const categoria = gasto.categoria || 'Sem categoria';
      acc[categoria] = (acc[categoria] || 0) + gasto.valor;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const maiorCategoria = categorias[0]?.[1] ?? 0;

  const ultimos: Row[] = ordenarPorData([
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ]).slice(0, 5);

  const comparacao = Math.abs(deltaSaldo) < 1
    ? `Praticamente estável em relação a ${mesIdx > 0 ? MESES_NOMES[mesIdx - 1] : 'dezembro'}.`
    : `${deltaSaldo >= 0 ? 'Acima' : 'Abaixo'} de ${mesIdx > 0 ? MESES_NOMES[mesIdx - 1] : 'dezembro'} em ${fmtVal(Math.abs(deltaSaldo))}.`;
  const insight = vazio
    ? `Ainda não há movimentações em ${mesNome}. Quando você registrar a primeira, o resumo aparece aqui.`
    : c.economiaReal >= 0
      ? `As entradas cobrem as saídas e deixam ${fmtVal(c.economiaReal)} livres neste mês.`
      : `As saídas superam as entradas em ${fmtVal(Math.abs(c.economiaReal))} neste mês.`;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 pb-28 pt-2 lg:pb-10">
      <Reveal>
        <header className="border-b border-border pb-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-sm font-medium text-muted-foreground">{mesNome} de {ano}</p>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={onConferirSaldo} disabled={!ref.corrente}>
                <Scale className="size-4" /> Conferir saldo
              </Button>
              <Button className="hidden lg:inline-flex" size="sm" onClick={onNovoLancamento}>
                <Plus className="size-4" /> Novo lançamento
              </Button>
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(17rem,0.55fr)] lg:items-end">
            <div>
              <p className="text-sm text-muted-foreground">{ref.rotulo}</p>
              <h1 className="num mt-2 text-4xl font-bold leading-none sm:text-5xl lg:text-[3.25rem]">
                {fmtVal(saldoAtual)}
              </h1>
            </div>
            <div className="border-l-2 border-border pl-4">
              <p className={cn('num flex items-center gap-2 text-sm font-semibold', deltaSaldo >= 0 ? 'text-success' : 'text-destructive')}>
                {deltaSaldo >= 0 ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
                {comparacao}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{insight}</p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 border-y border-border py-4">
            <div className="min-w-0 pr-3 sm:pr-6">
              <p className="text-xs text-muted-foreground">Entradas</p>
              <p className="num mt-1 truncate text-base font-semibold text-success sm:text-xl">{fmtVal(c.totalEntradas)}</p>
              <p className="mt-1 break-words text-xs leading-relaxed text-muted-foreground">
                <span className="block">Receitas <span className="whitespace-nowrap">{fmtVal(c.totalReceita)}</span></span>
                <span className="block">Rendimentos <span className="num whitespace-nowrap font-semibold text-success">+{fmtVal(c.totalRend)}</span>
                {saldoAnterior > 0 && c.totalRend > 0 ? <span className="hidden sm:inline"> ({((c.totalRend / saldoAnterior) * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)</span> : null}</span>
              </p>
            </div>
            <div className="min-w-0 border-x border-border px-3 sm:px-6">
              <p className="text-xs text-muted-foreground">Saídas</p>
              <p className="num mt-1 truncate text-base font-semibold text-destructive sm:text-xl">{fmtVal(c.totalGastos)}</p>
            </div>
            <div className="min-w-0 pl-3 sm:pl-6">
              <p className="text-xs text-muted-foreground">Economia</p>
              <p className={cn('num mt-1 truncate text-base font-semibold sm:text-xl', c.economiaReal >= 0 ? 'text-success' : 'text-destructive')}>
                {fmtVal(c.economiaReal)}
              </p>
            </div>
          </div>
        </header>
      </Reveal>

      {!vazio ? (
        <Reveal>
          <section className="grid gap-10 lg:grid-cols-[minmax(15rem,0.7fr)_minmax(0,1.3fr)]">
            {ref.corrente ? (
            <div className="border-t border-border pt-5">
              <h2 className="font-display text-xl font-semibold">Ritmo do mês</h2>
              <p className={cn('num mt-5 text-3xl font-semibold', bateuMeta && 'text-success')}>
                {bateuMeta ? 'Meta batida' : `${Math.min(99, pct(Math.max(0, c.economiaReal), meta))}%`}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {bateuMeta
                  ? `Economia de ${fmtVal(c.economiaReal)}, ${fmtVal(c.economiaReal - meta)} acima da meta de ${fmtVal(meta)}.`
                  : `da meta de economia de ${fmtVal(meta)}`}
              </p>
              <div className="mt-5 h-1.5 w-full overflow-hidden rounded-sm bg-muted">
                <div
                  className={cn('h-full rounded-sm', bateuMeta ? 'bg-success' : 'bg-warning')}
                  style={{ width: `${bateuMeta ? 100 : Math.min(99, Math.max(0, pct(c.economiaReal, meta)))}%` }}
                />
              </div>
              {!bateuMeta ? <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {`Faltam ${fmtVal(Math.max(0, meta - c.economiaReal))} para bater a meta, com ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'} restantes.`}
              </p> : null}
              {c.totalEntradas > 0 ? <p className="mt-3 text-xs text-muted-foreground">
                Você poupou {Math.round((c.economiaReal / c.totalEntradas) * 100)}% do que entrou no mês.
              </p> : null}
            </div>
            ) : <div />}

            <div className="border-t border-border pt-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-semibold">Gastos por categoria</h2>
                <Button variant="ghost" size="sm" onClick={() => onVerMes(mesId)}>Ver mês <ArrowRight className="size-4" /></Button>
              </div>
              <div className="mt-5 space-y-4">
                {categorias.slice(0, 6).map(([categoria, valor]) => (
                  <div key={categoria}>
                    <div className="flex items-baseline justify-between gap-4 text-sm">
                      <span className="truncate font-medium">{categoria}</span>
                      <span className="num shrink-0 text-muted-foreground">{fmtVal(valor)} · {pct(valor, c.totalGastos)}%</span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-sm bg-muted">
                      <div className="h-full rounded-sm" style={{ width: `${pct(valor, maiorCategoria)}%`, backgroundColor: catColor(categoria) }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </Reveal>
      ) : null}

      <section className="finance-notices flex flex-col gap-3">
        <Reveal className="empty:hidden">
          <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data} recorrentes={recorrentes} onChanged={onChanged} />
        </Reveal>
        <Reveal className="empty:hidden" delay={60}>
          <PendentesCategoria data={data} onChanged={onChanged} />
        </Reveal>
      </section>

      <section className="grid gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(19rem,0.85fr)]">
        <Reveal>
          <div className="border-t border-border pt-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold">Movimentos recentes</h2>
              {ultimos.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => onVerMes(mesId)}>
                  <Receipt className="size-4" /> Ver todos
                </Button>
              ) : null}
            </div>
            {ultimos.length > 0 ? (
              <div className="mt-4 divide-y divide-border">
                {ultimos.map(({ item, tipo }) => {
                  const isGasto = tipo === 'gastos';
                  return (
                    <div key={item.id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-3 py-3.5">
                      <span className="num text-xs text-muted-foreground">{dataCurtaLanc(item.data)}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{item.descricao || item.categoria || 'Sem descrição'}</span>
                        <span className="block truncate text-xs text-muted-foreground">{item.categoria || (isGasto ? 'Sem categoria' : tipo === 'receitas' ? 'Receita' : 'Rendimento')}</span>
                      </span>
                      <span className={cn('num text-sm font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                        {isGasto ? '−' : '+'}{fmtVal(item.valor)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">Nenhum movimento registrado em {mesNome}.</p>
            )}
          </div>
        </Reveal>

        <Reveal delay={80}>
          <div className="border-t border-border pt-5">
            <h2 className="font-display text-xl font-semibold">Perguntar às suas finanças</h2>
            <p className="mt-1 text-sm text-muted-foreground">Consulte seus lançamentos usando palavras comuns.</p>
            <div className="mt-5">
              <PerguntaBar data={data} recorrentes={recorrentes} metasNomeadas={metasNomeadas} metasCategorias={metasCategorias} />
            </div>
          </div>
        </Reveal>
      </section>

      <FloatingAddButton onClick={onNovoLancamento} />
    </div>
  );
}