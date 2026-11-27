import {
  MESES_IDS, MESES_NOMES, SEM_CAT, dataCurtaLanc,
  type AnoData, type Lancamento, type MesId, type MetaCategoria, type Recorrente,
} from './constants';
import { computeMes, fmtVal, getMeta } from './logic';

/**
 * Camada de "assistente": funções puras que leem os lançamentos e produzem números e frases.
 * Sem rede, sem IA, sem efeitos colaterais — a mesma entrada sempre gera a mesma saída.
 */

export interface PontoRitmo {
  dia: number;
  /** Gasto acumulado até o dia (null depois de hoje). */
  atual: number | null;
  /** Gasto acumulado no mês anterior no mesmo dia (null se não houver mês anterior com dados). */
  anterior: number | null;
  /** Trajetória projetada de hoje até o fim do mês (null antes de hoje). */
  projecao: number | null;
}

export interface Projecao {
  /** Média diária dos gastos variáveis (exclui lançamentos vindos de fixos). */
  mediaDiariaVariavel: number;
  pendentesGasto: number;
  pendentesReceita: number;
  gastoProjetado: number;
  /** Entradas registradas + fixos de entrada pendentes − gasto projetado. Null sem entradas. */
  sobraProjetada: number | null;
  meta: number;
  /** Maior gasto total do mês que ainda permite bater a meta. Null sem entradas. */
  tetoGasto: number | null;
  /** Quanto pode gastar por dia até o fim do mês para bater a meta. Negativo = fora de alcance. */
  porDiaParaMeta: number | null;
  /** Menos de 5 dias de dados: a média diária ainda é instável. */
  baixaConfianca: boolean;
}

export interface AlertaOrcamento {
  categoria: string;
  gasto: number;
  limite: number;
  pct: number;
  estourou: boolean;
}

export type TomInsight = 'positivo' | 'atencao' | 'neutro';

export interface Insight {
  id: 'orcamento' | 'projecao' | 'ritmo' | 'maior-gasto';
  tom: TomInsight;
  texto: string;
}

export interface AnaliseMes {
  mesNome: string;
  diaAtual: number;
  diasNoMes: number;
  diasRestantes: number;
  gastoAtual: number;
  entradasAtuais: number;
  anteriorMesmoPonto: number | null;
  mesAnteriorNome: string | null;
  pontos: PontoRitmo[];
  projecao: Projecao;
  alertas: AlertaOrcamento[];
  leitura: Insight[];
}

export interface EntradaAnalise {
  data: AnoData;
  ano: number;
  mesIdx: number;
  hoje: Date;
  metas: Record<string, number>;
  metasCategorias: MetaCategoria[];
  /** Fixos ativos ainda não lançados neste mês (use recorrentesPendentes). */
  pendentes: Recorrente[];
}

const diaDoLancamento = (l: Lancamento) => Number(l.data.slice(8, 10));

/** acc[d] = gasto acumulado até o dia d (acc[0] = 0). */
function acumuladoPorDia(lancs: Lancamento[], diasNoMes: number): number[] {
  const porDia = new Array<number>(diasNoMes + 1).fill(0);
  for (const l of lancs) {
    const d = diaDoLancamento(l);
    if (d >= 1 && d <= diasNoMes) porDia[d] += l.valor;
  }
  const acc = [0];
  let soma = 0;
  for (let d = 1; d <= diasNoMes; d++) {
    soma += porDia[d];
    acc.push(soma);
  }
  return acc;
}

function gastoPorCategoriaAte(lancs: Lancamento[], dia: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of lancs) {
    if (diaDoLancamento(l) > dia) continue;
    const cat = l.categoria || SEM_CAT;
    out[cat] = (out[cat] ?? 0) + l.valor;
  }
  return out;
}

export function alertasOrcamento(
  data: AnoData, mesId: MesId, metasCategorias: MetaCategoria[],
): AlertaOrcamento[] {
  const c = computeMes(data, mesId);
  return metasCategorias
    .filter((m) => m.mes === mesId && m.valorLimite > 0)
    .map((m) => {
      const gasto = (c.catWeeks[m.categoria] ?? [0, 0, 0, 0]).reduce((a, b) => a + b, 0);
      const pct = (gasto / m.valorLimite) * 100;
      return { categoria: m.categoria, gasto, limite: m.valorLimite, pct, estourou: gasto > m.valorLimite };
    })
    .filter((a) => a.pct >= 90)
    .sort((a, b) => b.pct - a.pct);
}

export function analisarMes(e: EntradaAnalise): AnaliseMes {
  const { data, ano, mesIdx, hoje, metas, metasCategorias, pendentes } = e;
  const mesId = MESES_IDS[mesIdx];
  const mesNome = MESES_NOMES[mesIdx].toLowerCase();
  const diasNoMes = new Date(ano, mesIdx + 1, 0).getDate();
  const diaAtual = Math.min(Math.max(1, hoje.getDate()), diasNoMes);
  const diasRestantes = diasNoMes - diaAtual;

  const gastos = data[mesId].gastos;
  const c = computeMes(data, mesId);
  const accAtual = acumuladoPorDia(gastos, diasNoMes);
  const gastoAtual = accAtual[diaAtual];
  const entradasAtuais = c.totalEntradas;

  // Mês anterior (só dentro do mesmo ano, e só se tiver algum dado).
  let accAnt: number[] | null = null;
  let diasAnt = 0;
  let gastosAnt: Lancamento[] = [];
  let mesAnteriorNome: string | null = null;
  if (mesIdx > 0) {
    const antId = MESES_IDS[mesIdx - 1];
    const cAnt = computeMes(data, antId);
    if (cAnt.totalGastos > 0 || cAnt.totalEntradas > 0) {
      diasAnt = new Date(ano, mesIdx, 0).getDate();
      gastosAnt = data[antId].gastos;
      accAnt = acumuladoPorDia(gastosAnt, diasAnt);
      mesAnteriorNome = MESES_NOMES[mesIdx - 1].toLowerCase();
    }
  }
  const anteriorMesmoPonto = accAnt ? accAnt[Math.min(diaAtual, diasAnt)] : null;

  // Projeção: gastos variáveis seguem a média diária; fixos pendentes entram inteiros.
  const variavel = gastos.filter((g) => !g.recorrenteId).reduce((a, g) => a + g.valor, 0);
  const mediaDiariaVariavel = variavel / diaAtual;
  const pendentesGasto = pendentes.filter((r) => r.tipo === 'gasto').reduce((a, r) => a + r.valor, 0);
  const pendentesReceita = pendentes.filter((r) => r.tipo !== 'gasto').reduce((a, r) => a + r.valor, 0);
  const gastoProjetado = gastoAtual + mediaDiariaVariavel * diasRestantes + pendentesGasto;
  const meta = getMeta(metas, mesId);
  const temEntradas = entradasAtuais > 0;
  const entradasPrevistas = entradasAtuais + pendentesReceita;
  const sobraProjetada = temEntradas ? entradasPrevistas - gastoProjetado : null;
  const tetoGasto = temEntradas ? entradasPrevistas - meta : null;
  const porDiaParaMeta = tetoGasto != null && diasRestantes > 0
    ? (tetoGasto - gastoAtual - pendentesGasto) / diasRestantes
    : null;
  const projecao: Projecao = {
    mediaDiariaVariavel, pendentesGasto, pendentesReceita, gastoProjetado,
    sobraProjetada, meta, tetoGasto, porDiaParaMeta, baixaConfianca: diaAtual < 5,
  };

  const pontos: PontoRitmo[] = [];
  for (let d = 1; d <= diasNoMes; d++) {
    pontos.push({
      dia: d,
      atual: d <= diaAtual ? accAtual[d] : null,
      anterior: accAnt ? accAnt[Math.min(d, diasAnt)] : null,
      projecao: d < diaAtual ? null
        : diasRestantes === 0 ? gastoAtual
        : gastoAtual + ((gastoProjetado - gastoAtual) * (d - diaAtual)) / diasRestantes,
    });
  }

  const alertas = alertasOrcamento(data, mesId, metasCategorias);

  // ---- Frases (máx. 3, em ordem de prioridade) ----
  const leitura: Insight[] = [];

  if (alertas.length) {
    const a = alertas[0];
    const outras = alertas.length - 1;
    const extra = outras > 0 ? ` Há mais ${outras} ${outras === 1 ? 'categoria perto' : 'categorias perto'} do limite.` : '';
    leitura.push({
      id: 'orcamento', tom: 'atencao',
      texto: a.estourou
        ? `${a.categoria} estourou o limite em ${fmtVal(a.gasto - a.limite)} (${fmtVal(a.gasto)} de ${fmtVal(a.limite)}).${extra}`
        : `${a.categoria} já usou ${Math.round(a.pct)}% do limite (${fmtVal(a.gasto)} de ${fmtVal(a.limite)}).${extra}`,
    });
  }

  if (sobraProjetada != null && !projecao.baixaConfianca && diasRestantes > 0) {
    let texto: string;
    let tom: TomInsight;
    if (sobraProjetada >= meta) {
      tom = 'positivo';
      texto = `No ritmo atual você termina ${mesNome} com sobra de ${fmtVal(sobraProjetada)}, ${fmtVal(sobraProjetada - meta)} acima da meta de ${fmtVal(meta)}.`;
    } else if (sobraProjetada >= 0) {
      tom = 'atencao';
      const caminho = porDiaParaMeta != null && porDiaParaMeta > 0
        ? ` Para alcançá-la, o gasto diário precisa ficar em ${fmtVal(porDiaParaMeta)}.`
        : ' Com as entradas registradas, a meta já não é alcançável.';
      texto = `No ritmo atual a sobra de ${mesNome} fica em ${fmtVal(sobraProjetada)}, ${fmtVal(meta - sobraProjetada)} abaixo da meta de ${fmtVal(meta)}.${caminho}`;
    } else {
      tom = 'atencao';
      texto = `No ritmo atual os gastos superam as entradas registradas em ${fmtVal(-sobraProjetada)} ao fim de ${mesNome}.`;
    }
    leitura.push({ id: 'projecao', tom, texto });
  }

  if (anteriorMesmoPonto != null && mesAnteriorNome && (gastoAtual > 0 || anteriorMesmoPonto > 0)) {
    const diff = gastoAtual - anteriorMesmoPonto;
    if (Math.abs(diff) < 1) {
      leitura.push({
        id: 'ritmo', tom: 'neutro',
        texto: `Até o dia ${diaAtual} seus gastos estão iguais ao mesmo ponto de ${mesAnteriorNome} (${fmtVal(gastoAtual)}).`,
      });
    } else {
      const agora = gastoPorCategoriaAte(gastos, diaAtual);
      const antes = gastoPorCategoriaAte(gastosAnt, Math.min(diaAtual, diasAnt));
      let catTop: string | null = null;
      let deltaTop = 0;
      for (const cat of new Set([...Object.keys(agora), ...Object.keys(antes)])) {
        const delta = (agora[cat] ?? 0) - (antes[cat] ?? 0);
        if (Math.sign(delta) === Math.sign(diff) && Math.abs(delta) > Math.abs(deltaTop)) {
          catTop = cat; deltaTop = delta;
        }
      }
      const causa = catTop && Math.abs(deltaTop) >= Math.abs(diff) * 0.5 ? `, principalmente em ${catTop}` : '';
      leitura.push({
        id: 'ritmo', tom: diff > 0 ? 'atencao' : 'positivo',
        texto: `Até o dia ${diaAtual} você gastou ${fmtVal(Math.abs(diff))} ${diff > 0 ? 'a mais' : 'a menos'} que no mesmo ponto de ${mesAnteriorNome} (${fmtVal(gastoAtual)} contra ${fmtVal(anteriorMesmoPonto)})${causa}.`,
      });
    }
  }

  if (gastos.length) {
    const maior = gastos.reduce((a, b) => (b.valor > a.valor ? b : a));
    leitura.push({
      id: 'maior-gasto', tom: 'neutro',
      texto: `Maior gasto de ${mesNome}: ${maior.descricao || maior.categoria || 'sem descrição'}, ${fmtVal(maior.valor)} em ${dataCurtaLanc(maior.data)}.`,
    });
  }

  return {
    mesNome, diaAtual, diasNoMes, diasRestantes, gastoAtual, entradasAtuais,
    anteriorMesmoPonto, mesAnteriorNome, pontos, projecao, alertas,
    leitura: leitura.slice(0, 3),
  };
}
