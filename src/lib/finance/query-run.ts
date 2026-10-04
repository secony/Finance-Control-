import {
  MESES_IDS, MESES_NOMES,
  type AnoData, type Lancamento, type MesId, type MetaCategoria, type MetaNomeada,
  type Recorrente, type Tipo,
} from './constants';
import { fmtVal } from './logic';
import type { ConsultaFinanceira, JanelaTempo } from './query-parser';

export interface RespostaConsulta {
  texto: string;
  valor: number;
  quantidade: number;
}

/** Dados extras necessários para escopos além de lançamentos. */
export interface ContextoConsulta {
  metasNomeadas?: MetaNomeada[];
  metasCategorias?: MetaCategoria[];
  recorrentes?: Recorrente[];
}

const TIPO_KEY: Record<Tipo, 'gastos' | 'receitas' | 'rendimentos'> = {
  gasto: 'gastos',
  receita: 'receitas',
  rendimento: 'rendimentos',
};

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const POR_DATA = new Set(['hoje', 'ontem', 'semana', 'ultimosNDias', 'intervalo']);

function mesesDaJanela(j: JanelaTempo, hojeMes: MesId): MesId[] {
  if (j.kind === 'mes') return [j.mes];
  if (j.kind === 'ano') return [...MESES_IDS];
  if (POR_DATA.has(j.kind)) return [...MESES_IDS];
  const idx = MESES_IDS.indexOf(hojeMes);
  if (j.kind === 'mesPassado') return [MESES_IDS[Math.max(0, idx - 1)]];
  if (j.kind === 'trimestre') return MESES_IDS.slice(Math.max(0, idx - 2), idx + 1);
  return [hojeMes];
}

function dentroDoPeriodo(item: Lancamento, j: JanelaTempo, now: Date) {
  if (!POR_DATA.has(j.kind)) return true;
  const d = new Date(`${item.data}T12:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  if (j.kind === 'hoje') return d.toDateString() === now.toDateString();
  if (j.kind === 'ontem') {
    const ontem = new Date(now.getTime() - 86400000);
    return d.toDateString() === ontem.toDateString();
  }
  if (j.kind === 'ultimosNDias') return now.getTime() - d.getTime() <= j.n * 86400000;
  if (j.kind === 'intervalo') {
    const ini = new Date(`${j.inicio}T00:00:00`).getTime();
    const fim = new Date(`${j.fim}T23:59:59`).getTime();
    return d.getTime() >= ini && d.getTime() <= fim;
  }
  return now.getTime() - d.getTime() <= 7 * 86400000;
}

function rotuloJanela(j: JanelaTempo, hojeMes: MesId) {
  switch (j.kind) {
    case 'hoje': return 'Hoje';
    case 'ontem': return 'Ontem';
    case 'semana': return 'Nos últimos 7 dias';
    case 'ultimosNDias': return `Nos últimos ${j.n} dias`;
    case 'intervalo': return `Entre ${j.inicio} e ${j.fim}`;
    case 'trimestre': return 'No último trimestre';
    case 'ano': return 'Neste ano';
    case 'mesPassado': {
      const idx = Math.max(0, MESES_IDS.indexOf(hojeMes) - 1);
      return `Em ${MESES_NOMES[idx]}`;
    }
    case 'mes': return `Em ${MESES_NOMES[MESES_IDS.indexOf(j.mes)]}`;
    default: return `Em ${MESES_NOMES[MESES_IDS.indexOf(hojeMes)]}`;
  }
}

function verbo(tipos: Tipo[]) {
  if (tipos.length === 1 && tipos[0] === 'gasto') return 'você gastou';
  if (tipos.length === 1 && tipos[0] === 'rendimento') return 'você rendeu';
  return 'você recebeu';
}

function rotuloCategorias(cats: string[] | null | undefined) {
  if (!cats || cats.length === 0) return '';
  if (cats.length === 1) return ` com ${cats[0]}`;
  return ` com ${cats.slice(0, -1).join(', ')} e ${cats[cats.length - 1]}`;
}

function coletar(
  q: ConsultaFinanceira,
  data: AnoData,
  janela: JanelaTempo,
  now: Date,
  tipos: Tipo[] = q.tipos,
): Lancamento[] {
  const hojeMes = MESES_IDS[now.getMonth()];
  const meses = mesesDaJanela(janela, hojeMes);
  const termo = q.textoLivre ? norm(q.textoLivre) : null;
  const itens: Lancamento[] = [];
  for (const m of meses) {
    for (const tipo of tipos) {
      for (const item of data[m][TIPO_KEY[tipo]]) {
        const cat = item.categoria || 'Outros';
        if (q.categorias && q.categorias.length && !q.categorias.includes(cat)) continue;
        if (q.excluirCategorias && q.excluirCategorias.includes(cat)) continue;
        if (termo && !norm(item.descricao || '').includes(termo)) continue;
        if (!dentroDoPeriodo(item, janela, now)) continue;
        itens.push(item);
      }
    }
  }
  return itens;
}

const soma = (itens: Lancamento[]) => itens.reduce((a, i) => a + i.valor, 0);

function responderJanela(q: ConsultaFinanceira, data: AnoData, janela: JanelaTempo, now: Date): RespostaConsulta {
  const hojeMes = MESES_IDS[now.getMonth()];
  const rotulo = rotuloJanela(janela, hojeMes);
  const comCat = rotuloCategorias(q.categorias);
  const semCat = q.excluirCategorias?.length ? ` (sem contar ${q.excluirCategorias.join(', ')})` : '';
  const comTexto = q.textoLivre ? ` com "${q.textoLivre}"` : '';

  if (q.agregacao === 'saldo') {
    const entradas = soma(coletar(q, data, janela, now, ['receita', 'rendimento']));
    const gastos = soma(coletar(q, data, janela, now, ['gasto']));
    const saldo = entradas - gastos;
    return {
      texto: `${rotulo} entraram ${fmtVal(entradas)} e saíram ${fmtVal(gastos)}, ou seja, ${saldo >= 0 ? 'sobraram' : 'faltaram'} ${fmtVal(Math.abs(saldo))}.`,
      valor: saldo,
      quantidade: 1,
    };
  }

  if (q.agregacao === 'ranking') {
    const todos = coletar({ ...q, categorias: null }, data, janela, now, ['gasto']);
    if (todos.length === 0) return { texto: `${rotulo} não há gastos registrados.`, valor: 0, quantidade: 0 };
    const porCat = todos.reduce<Record<string, number>>((acc, i) => {
      const k = i.categoria || 'Outros';
      acc[k] = (acc[k] || 0) + i.valor;
      return acc;
    }, {});
    const ranking = Object.entries(porCat).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const lista = ranking.map(([c, v], n) => `${n + 1}. ${c}: ${fmtVal(v)}`).join(' · ');
    return {
      texto: `${rotulo} suas maiores categorias de gasto foram — ${lista}.`,
      valor: ranking[0][1],
      quantidade: ranking.length,
    };
  }

  const itens = coletar(q, data, janela, now);
  const total = soma(itens);

  if (q.agregacao === 'percentual') {
    const todos = coletar({ ...q, categorias: null, excluirCategorias: undefined, textoLivre: null }, data, janela, now);
    const totalGeral = soma(todos);
    const p = totalGeral > 0 ? (total / totalGeral) * 100 : 0;
    return {
      texto: `${rotulo}${comCat || comTexto} representa ${p.toFixed(1)}% do total de ${fmtVal(totalGeral)} (${fmtVal(total)}).`,
      valor: p,
      quantidade: itens.length,
    };
  }

  if (itens.length === 0) {
    return { texto: `${rotulo} não há nada registrado${comCat}${comTexto}${semCat}.`, valor: 0, quantidade: 0 };
  }

  if (q.agregacao === 'contagem') {
    return {
      texto: `${rotulo} você registrou ${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}${comCat}${comTexto}, somando ${fmtVal(total)}.`,
      valor: total,
      quantidade: itens.length,
    };
  }

  if (q.agregacao === 'maior' || q.agregacao === 'menor') {
    const alvo = q.agregacao === 'maior'
      ? itens.reduce((a, b) => (b.valor > a.valor ? b : a))
      : itens.reduce((a, b) => (b.valor < a.valor ? b : a));
    const desc = alvo.descricao ? ` (${alvo.descricao})` : '';
    const nome = q.tipos[0] === 'gasto' ? 'gasto' : 'lançamento';
    return {
      texto: `${rotulo} seu ${q.agregacao} ${nome} foi de ${fmtVal(alvo.valor)}${alvo.categoria ? ` com ${alvo.categoria}` : ''}${desc}.`,
      valor: alvo.valor,
      quantidade: itens.length,
    };
  }

  if (q.agregacao === 'media') {
    const media = total / itens.length;
    return {
      texto: `${rotulo} a média por lançamento${comCat}${comTexto} foi de ${fmtVal(media)} (${itens.length} no total, somando ${fmtVal(total)}).`,
      valor: media,
      quantidade: itens.length,
    };
  }

  return {
    texto: `${rotulo} ${verbo(q.tipos)} ${fmtVal(total)}${comCat}${comTexto}${semCat}, em ${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}.`,
    valor: total,
    quantidade: itens.length,
  };
}

function responderMetas(q: ConsultaFinanceira, ctx: ContextoConsulta): RespostaConsulta {
  const metas = ctx.metasNomeadas ?? [];
  if (metas.length === 0) {
    return { texto: 'Você ainda não cadastrou nenhuma meta.', valor: 0, quantidade: 0 };
  }
  const alvoNome = q.metaNome ? norm(q.metaNome) : null;
  const meta = (alvoNome && metas.find((m) => norm(m.nome).includes(alvoNome))) || metas[0];
  const falta = Math.max(0, meta.valorAlvo - meta.valorAtual);
  const p = meta.valorAlvo > 0 ? Math.min(100, (meta.valorAtual / meta.valorAlvo) * 100) : 0;
  return {
    texto: falta === 0
      ? `A meta "${meta.nome}" já foi atingida: ${fmtVal(meta.valorAtual)} de ${fmtVal(meta.valorAlvo)}.`
      : `Na meta "${meta.nome}" você já tem ${fmtVal(meta.valorAtual)} de ${fmtVal(meta.valorAlvo)} (${p.toFixed(0)}%), faltam ${fmtVal(falta)}.`,
    valor: falta,
    quantidade: 1,
  };
}

function responderOrcamento(
  q: ConsultaFinanceira, data: AnoData, ctx: ContextoConsulta, now: Date,
): RespostaConsulta {
  const hojeMes = MESES_IDS[now.getMonth()];
  const mes = q.janela.kind === 'mes' ? q.janela.mes : hojeMes;
  const orcamentos = (ctx.metasCategorias ?? []).filter((m) => m.mes === mes);
  if (orcamentos.length === 0) {
    return { texto: `Não há orçamento por categoria definido para ${MESES_NOMES[MESES_IDS.indexOf(mes)]}.`, valor: 0, quantidade: 0 };
  }
  const alvo = q.categorias?.length
    ? orcamentos.filter((o) => q.categorias!.includes(o.categoria))
    : orcamentos;
  if (alvo.length === 0) {
    return { texto: `Essa categoria não tem orçamento definido em ${MESES_NOMES[MESES_IDS.indexOf(mes)]}.`, valor: 0, quantidade: 0 };
  }
  const partes = alvo.map((o) => {
    const gasto = data[mes].gastos
      .filter((g) => (g.categoria || 'Outros') === o.categoria)
      .reduce((a, g) => a + g.valor, 0);
    const diff = gasto - o.valorLimite;
    return diff > 0
      ? `${o.categoria} estourou em ${fmtVal(diff)} (gastou ${fmtVal(gasto)} de ${fmtVal(o.valorLimite)})`
      : `${o.categoria} está dentro, com ${fmtVal(Math.abs(diff))} de folga (gastou ${fmtVal(gasto)} de ${fmtVal(o.valorLimite)})`;
  });
  const primeiro = alvo[0];
  const gastoPrim = data[mes].gastos
    .filter((g) => (g.categoria || 'Outros') === primeiro.categoria)
    .reduce((a, g) => a + g.valor, 0);
  return {
    texto: `Em ${MESES_NOMES[MESES_IDS.indexOf(mes)]}, ${partes.join('; ')}.`,
    valor: Math.abs(gastoPrim - primeiro.valorLimite),
    quantidade: alvo.length,
  };
}

function responderRecorrentes(q: ConsultaFinanceira, ctx: ContextoConsulta): RespostaConsulta {
  const ativos = (ctx.recorrentes ?? []).filter((r) => r.ativo && r.tipo === 'gasto')
    .filter((r) => !q.categorias?.length || q.categorias.includes(r.categoria || 'Outros'));
  if (ativos.length === 0) {
    return { texto: 'Você não tem gastos fixos cadastrados.', valor: 0, quantidade: 0 };
  }
  const total = ativos.reduce((a, r) => a + r.valor, 0);
  return {
    texto: `Seus gastos fixos somam ${fmtVal(total)} por mês, em ${ativos.length} ${ativos.length === 1 ? 'lançamento' : 'lançamentos'} recorrentes.`,
    valor: total,
    quantidade: ativos.length,
  };
}

/** consulta estruturada → resposta narrativa. */
export function executarConsulta(
  q: ConsultaFinanceira,
  data: AnoData,
  ctx: ContextoConsulta = {},
  now = new Date(),
): RespostaConsulta {
  if (q.escopo === 'metas') return responderMetas(q, ctx);
  if (q.escopo === 'orcamento') return responderOrcamento(q, data, ctx, now);
  if (q.escopo === 'recorrentes') return responderRecorrentes(q, ctx);

  const base = responderJanela(q, data, q.janela, now);
  if (!q.compararCom) return base;

  const outro = responderJanela(q, data, q.compararCom, now);
  const hojeMes = MESES_IDS[now.getMonth()];
  const diff = base.valor - outro.valor;
  const comparativo = Math.abs(diff) < 0.01
    ? 'praticamente o mesmo valor nos dois períodos.'
    : `${fmtVal(Math.abs(diff))} ${diff > 0 ? 'a mais' : 'a menos'} em ${rotuloJanela(q.janela, hojeMes).replace(/^(Em|No|Na|Nos|Neste|Hoje|Ontem)\s*/i, '') || 'no primeiro período'}.`;
  return {
    texto: `${base.texto} Já ${rotuloJanela(q.compararCom, hojeMes).toLowerCase()}, o valor foi ${fmtVal(outro.valor)} — ${comparativo}`,
    valor: base.valor,
    quantidade: base.quantidade + outro.quantidade,
  };
}
