import { MESES_IDS, MESES_NOMES, type AnoData, type Lancamento, type MesId, type Tipo } from './constants';
import { fmtVal } from './logic';
import type { ConsultaFinanceira, JanelaTempo } from './query-parser';

export interface RespostaConsulta {
  texto: string;
  valor: number;
  quantidade: number;
}

const TIPO_KEY: Record<Tipo, 'gastos' | 'receitas' | 'rendimentos'> = {
  gasto: 'gastos',
  receita: 'receitas',
  rendimento: 'rendimentos',
};

function mesesDaJanela(j: JanelaTempo, hojeMes: MesId): MesId[] {
  if (j.kind === 'mes') return [j.mes];
  if (j.kind === 'ano') return [...MESES_IDS];
  return [hojeMes];
}

function dentroDoPeriodo(item: Lancamento, j: JanelaTempo, now: Date) {
  if (j.kind !== 'hoje' && j.kind !== 'semana') return true;
  const d = new Date(item.created_at);
  if (Number.isNaN(d.getTime())) return false;
  if (j.kind === 'hoje') return d.toDateString() === now.toDateString();
  return now.getTime() - d.getTime() <= 7 * 86400000;
}

function rotuloJanela(j: JanelaTempo, hojeMes: MesId) {
  switch (j.kind) {
    case 'hoje': return 'Hoje';
    case 'semana': return 'Nos últimos 7 dias';
    case 'ano': return 'Neste ano';
    case 'mes': return `Em ${MESES_NOMES[MESES_IDS.indexOf(j.mes)]}`;
    default: return `Em ${MESES_NOMES[MESES_IDS.indexOf(hojeMes)]}`;
  }
}

function verbo(tipos: Tipo[]) {
  if (tipos.length === 1 && tipos[0] === 'gasto') return 'você gastou';
  if (tipos.length === 1 && tipos[0] === 'rendimento') return 'você rendeu';
  return 'você recebeu';
}

/** consulta estruturada → resposta narrativa. */
export function executarConsulta(q: ConsultaFinanceira, data: AnoData, now = new Date()): RespostaConsulta {
  const hojeMes = MESES_IDS[now.getMonth()];
  const meses = mesesDaJanela(q.janela, hojeMes);

  const itens: Lancamento[] = [];
  for (const m of meses) {
    for (const tipo of q.tipos) {
      for (const item of data[m][TIPO_KEY[tipo]]) {
        if (q.categoria && (item.categoria || 'Outros') !== q.categoria) continue;
        if (!dentroDoPeriodo(item, q.janela, now)) continue;
        itens.push(item);
      }
    }
  }

  const rotulo = rotuloJanela(q.janela, hojeMes);
  const comCat = q.categoria ? ` com ${q.categoria}` : '';
  const total = itens.reduce((a, i) => a + i.valor, 0);

  if (itens.length === 0) {
    return { texto: `${rotulo} não há nada registrado${comCat}.`, valor: 0, quantidade: 0 };
  }

  if (q.agregacao === 'contagem') {
    return {
      texto: `${rotulo} você registrou ${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}${comCat}, somando ${fmtVal(total)}.`,
      valor: total,
      quantidade: itens.length,
    };
  }

  if (q.agregacao === 'maior') {
    const maior = itens.reduce((a, b) => (b.valor > a.valor ? b : a));
    const desc = maior.descricao ? ` (${maior.descricao})` : '';
    return {
      texto: `${rotulo} seu maior ${q.tipos[0] === 'gasto' ? 'gasto' : 'lançamento'} foi de ${fmtVal(maior.valor)}${maior.categoria ? ` com ${maior.categoria}` : ''}${desc}.`,
      valor: maior.valor,
      quantidade: itens.length,
    };
  }

  if (q.agregacao === 'media') {
    const media = total / itens.length;
    return {
      texto: `${rotulo} a média por lançamento${comCat} foi de ${fmtVal(media)} (${itens.length} no total, somando ${fmtVal(total)}).`,
      valor: media,
      quantidade: itens.length,
    };
  }

  return {
    texto: `${rotulo} ${verbo(q.tipos)} ${fmtVal(total)}${comCat}, em ${itens.length} ${itens.length === 1 ? 'lançamento' : 'lançamentos'}.`,
    valor: total,
    quantidade: itens.length,
  };
}
