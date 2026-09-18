import { Plus, Receipt, Scale, TrendingUp, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  MESES_IDS, MESES_NOMES, type AjusteSaldo, type AnoData, type Lancamento, type MetaCategoria,
  type MetaNomeada, type MesId, type Recorrente,
} from '@/lib/finance/constants';
import { computeMes, computeSaldos, fmtVal, pct } from '@/lib/finance/logic';
import { catColor, catIcon } from '@/lib/finance/theme';
import { Reveal } from '@/components/ui/reveal';
import { RecorrentesAviso } from './recorrentes-aviso';
import { PerguntaBar } from './pergunta-bar';
import { PendentesCategoria } from './pendentes-categoria';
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
}

type Row = { item: Lancamento; tipo: 'gastos' | 'receitas' | 'rendimentos' };

function saudacao(h: number) {
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function quando(iso: string, now: Date) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recentemente';
  const dias = Math.floor((now.getTime() - d.getTime()) / 86400000);
  if (dias <= 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  if (dias < 30) return `Há ${dias} dias`;
  return 'Há algum tempo';
}

export function DashboardView({
  uid, ano, data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial,
  onNovoLancamento, onVerMes, onConferirSaldo, onChanged,
}: Props) {
  const now = new Date();
  const mesIdx = now.getMonth();
  const mesId = MESES_IDS[mesIdx];
  const mesNome = MESES_NOMES[mesIdx];

  const c = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAtual = saldos[mesId];
  const saldoAnterior = mesIdx > 0 ? saldos[MESES_IDS[mesIdx - 1]] : saldoInicial;
  const deltaSaldo = saldoAtual - saldoAnterior;

  const meta = metas[mesId];
  const temMeta = meta != null && meta > 0;
  const diasNoMes = new Date(now.getFullYear(), mesIdx + 1, 0).getDate();
  const diasRestantes = Math.max(0, diasNoMes - now.getDate());

  const d = data[mesId];
  const vazio = c.totalGastos === 0 && c.totalEntradas === 0;

  const economiaAno = MESES_IDS.reduce((a, m) => a + computeMes(data, m).economiaReal, 0);

  const topCat = Object.entries(
    d.gastos.reduce<Record<string, number>>((acc, g) => {
      const k = g.categoria || 'Outros';
      acc[k] = (acc[k] || 0) + g.valor;
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1])[0];

  const ultimos: Row[] = [
    ...d.gastos.map((item) => ({ item, tipo: 'gastos' as const })),
    ...d.receitas.map((item) => ({ item, tipo: 'receitas' as const })),
    ...d.rendimentos.map((item) => ({ item, tipo: 'rendimentos' as const })),
  ]
    .sort((a, b) => (a.item.created_at < b.item.created_at ? 1 : -1))
    .slice(0, 3);

  let subtitulo: string;
  if (vazio) subtitulo = `Ainda não há nada lançado em ${mesNome} — bora começar?`;
  else if (temMeta && c.totalGastos > meta) subtitulo = `Você já passou da meta esse mês, vale dar uma olhada.`;
  else if (diasRestantes <= 5) subtitulo = `Faltam ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'} pra fechar ${mesNome}.`;
  else if (temMeta) subtitulo = `Você está indo bem em ${mesNome}.`;
  else subtitulo = `Aqui está como ${mesNome} está indo até agora.`;

  const insightPrincipal = c.economiaReal >= 0
    ? `Neste mês você guardou ${fmtVal(c.economiaReal)}, o que leva o seu saldo acumulado a ${fmtVal(saldoAtual)}.`
    : `Neste mês você gastou ${fmtVal(Math.abs(c.economiaReal))} a mais do que entrou, e seu saldo acumulado está em ${fmtVal(saldoAtual)}.`;

  const insightAno = economiaAno >= 0
    ? `No ano, sua economia soma ${fmtVal(economiaAno)}.`
    : `No ano, você está ${fmtVal(Math.abs(economiaAno))} no vermelho.`;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-14 pb-28 pt-2 lg:pb-10">
      <Reveal><header className="flex flex-col gap-3">
        <h1 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
          {saudacao(now.getHours())}, Guilherme 👋
        </h1>
        <p className="text-base text-muted-foreground">{subtitulo}</p>
      </header></Reveal>

      <Reveal><PerguntaBar data={data} recorrentes={recorrentes}
        metasNomeadas={metasNomeadas} metasCategorias={metasCategorias} /></Reveal>

      <Reveal className="empty:hidden">
        <RecorrentesAviso uid={uid} ano={ano} mesId={mesId} data={data}
          recorrentes={recorrentes} onChanged={onChanged} />
      </Reveal>

      <Reveal className="empty:hidden">
        <PendentesCategoria data={data} onChanged={onChanged} />
      </Reveal>


      {!vazio ? (
        <>
          <Reveal><section className="rounded-2xl border border-primary/30 bg-primary/5 p-6 sm:p-8">
            <p className="font-display text-xl font-semibold leading-relaxed sm:text-2xl">
              {insightPrincipal}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{insightAno}</p>
          </section></Reveal>

          <section className="flex flex-col gap-4">
            {topCat ? (
              <Reveal delay={0}><Card className="flex items-start gap-4 p-5">
                {(() => {
                  const Icon = catIcon(topCat[0]);
                  const color = catColor(topCat[0]);
                  return (
                    <span
                      className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl"
                      style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
                    >
                      <Icon className="size-4" />
                    </span>
                  );
                })()}
                <p className="text-sm leading-relaxed">
                  Seu maior gasto do mês foi com <strong className="font-semibold">{topCat[0]}</strong>:{' '}
                  <span className="num font-semibold">{fmtVal(topCat[1])}</span>, cerca de {pct(topCat[1], c.totalGastos)}% de tudo que saiu.
                </p>
              </Card></Reveal>

            ) : null}

            {temMeta ? (
              <Reveal delay={60}><Card className="flex items-start gap-4 p-5">
                <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                  <TrendingUp className="size-4" />
                </span>
                <p className="text-sm leading-relaxed">
                  {c.totalGastos > meta
                    ? <>Você passou da meta de <span className="num">{fmtVal(meta)}</span> em <span className="num font-semibold text-destructive">{fmtVal(c.totalGastos - meta)}</span>.</>
                    : <>Ainda cabem <span className="num font-semibold text-success">{fmtVal(meta - c.totalGastos)}</span> dentro da sua meta de <span className="num">{fmtVal(meta)}</span> para {mesNome}.</>}
                </p>
              </Card></Reveal>
            ) : null}

            <Reveal delay={120}><Card className="flex items-start gap-4 p-5">
              <span className={cn(
                'mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl',
                deltaSaldo >= 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
              )}>
                <ArrowUpRight className={cn('size-4', deltaSaldo < 0 && 'rotate-90')} />
              </span>
              <p className="text-sm leading-relaxed">
                Seu saldo hoje é de <span className="num font-semibold">{fmtVal(saldoAtual)}</span>
                {Math.abs(deltaSaldo) >= 1
                  ? <>, {deltaSaldo >= 0 ? 'um aumento' : 'uma queda'} de <span className="num">{fmtVal(Math.abs(deltaSaldo))}</span> em relação ao mês passado.</>
                  : <>, praticamente igual ao mês passado.</>}
              </p>
            </Card></Reveal>

            <Reveal delay={180}>
              <Button variant="outline" size="sm" className="self-start" onClick={onConferirSaldo}>
                <Scale className="size-4" /> Conferir saldo
              </Button>
            </Reveal>
          </section>

          {ultimos.length > 0 ? (
            <Reveal><section className="flex flex-col gap-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Por último</p>
              <div className="flex flex-col gap-4">
                {ultimos.map(({ item, tipo }) => {
                  const isGasto = tipo === 'gastos';
                  const Icon = isGasto ? catIcon(item.categoria) : tipo === 'receitas' ? ArrowUpRight : TrendingUp;
                  const color = isGasto ? catColor(item.categoria) : 'var(--success)';
                  const rotulo = isGasto ? item.categoria || 'Outros' : tipo === 'receitas' ? 'uma receita' : 'um rendimento';
                  return (
                    <div key={item.id} className="flex items-start gap-4">
                      <span
                        className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl"
                        style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}
                      >
                        <Icon className="size-4" />
                      </span>
                      <p className="text-sm leading-relaxed">
                        <span className="text-muted-foreground">{quando(item.created_at, now)}</span>{' '}
                        {isGasto ? 'você gastou' : 'você recebeu'}{' '}
                        <span className={cn('num font-semibold', isGasto ? 'text-destructive' : 'text-success')}>
                          {fmtVal(item.valor)}
                        </span>{' '}
                        {isGasto ? <>com {rotulo}</> : <>de {rotulo}</>}
                        {item.descricao ? <span className="text-muted-foreground"> ({item.descricao})</span> : null}
                      </p>
                    </div>
                  );
                })}
              </div>
              <Button variant="ghost" className="self-start text-primary" onClick={() => onVerMes(mesId)}>
                <Receipt className="size-4" /> Ver {mesNome} completo
              </Button>
            </section></Reveal>
          ) : null}
        </>
      ) : null}

      <Reveal><section className="flex flex-col items-start gap-4 border-t border-border pt-8">
        <p className="font-display text-lg font-semibold">Quer registrar algo agora?</p>
        <Button className="hidden lg:inline-flex" onClick={onNovoLancamento}>
          <Plus className="size-4" /> Novo Lançamento
        </Button>
      </section></Reveal>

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
