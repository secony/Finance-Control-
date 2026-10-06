import { CATS, CATS_VIEW, SEM_CAT, MESES_IDS, META_PADRAO, type AjusteSaldo, type AnoData, type MesId } from './constants';

export const fmt = (v: number) => v === 0 ? '—' : 'R$' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtVal = (v: number) => 'R$' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pct = (v: number, t: number) => t === 0 ? 0 : Math.round(v / t * 100);
export function esc(s: unknown) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface ComputedMes {
  totalGastos: number;
  totalReceita: number;
  totalRend: number;
  totalEntradas: number;
  economiaReal: number;
  catWeeks: Record<string, number[]>;
}

export function computeMes(data: AnoData, mesId: MesId): ComputedMes {
  const d = data[mesId];
  const totalGastos = d.gastos.reduce((a, g) => a + g.valor, 0);
  const totalReceita = d.receitas.reduce((a, r) => a + r.valor, 0);
  const totalRend = d.rendimentos.reduce((a, r) => a + r.valor, 0);
  const totalEntradas = totalReceita + totalRend;
  const economiaReal = totalEntradas - totalGastos;
  const catWeeks: Record<string, number[]> = {};
  CATS_VIEW.forEach((c) => { catWeeks[c] = [0, 0, 0, 0]; });
  d.gastos.forEach((g) => {
    const sem = Math.max(0, Math.min(3, (g.semana || 1) - 1));
    const cat = !g.categoria ? SEM_CAT : catWeeks[g.categoria] ? g.categoria : 'Outros';
    catWeeks[cat][sem] += g.valor;
  });
  return { totalGastos, totalReceita, totalRend, totalEntradas, economiaReal, catWeeks };
}

export function computeSaldos(data: AnoData, saldoInicial: number, ajustes: AjusteSaldo[] = []) {
  const saldos: Record<MesId, number> = {} as Record<MesId, number>;
  let acumulado = saldoInicial;
  MESES_IDS.forEach((id) => {
    // Ajustes de reconciliação valem a partir do mês em que foram registrados.
    ajustes.forEach((a) => { if (a.mes === id) acumulado += a.diferenca; });
    acumulado += computeMes(data, id).economiaReal;
    saldos[id] = acumulado;
  });
  return saldos;
}


export function getMeta(metas: Record<string, number>, mesId: MesId) {
  return metas[mesId] ?? META_PADRAO;
}

export function calcularScore(data: AnoData, metas: Record<string, number>, saldoInicial: number, mesId: MesId, ajustes: AjusteSaldo[] = []) {
  const idx = MESES_IDS.indexOf(mesId);
  const c = computeMes(data, mesId);
  const meta = getMeta(metas, mesId);

  const pctMeta = meta > 0 ? Math.min(1, Math.max(0, c.economiaReal / meta)) : (c.economiaReal > 0 ? 1 : 0);
  const notaMeta = pctMeta * 30;

  const pctGasto = c.totalEntradas > 0 ? c.totalGastos / c.totalEntradas : (c.totalGastos > 0 ? 1 : 0);
  const notaGasto = Math.max(0, Math.min(1, 1 - pctGasto)) * 25;

  const janelaConstancia = MESES_IDS.slice(Math.max(0, idx - 5), idx + 1);
  const mesesComDadosConstancia = janelaConstancia.filter((id) => {
    const cc = computeMes(data, id); return cc.totalEntradas > 0 || cc.totalGastos > 0;
  });
  const cumpridos = mesesComDadosConstancia.filter((id) => computeMes(data, id).economiaReal >= getMeta(metas, id)).length;
  const notaConstancia = mesesComDadosConstancia.length > 0 ? (cumpridos / mesesComDadosConstancia.length) * 20 : 0;

  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const idxRef = Math.max(0, idx - 3);
  const saldoAtualMes = saldos[mesId];
  const saldoRef = idx >= 3 ? saldos[MESES_IDS[idxRef]] : saldoInicial;
  let notaTendencia: number;
  if (saldoAtualMes > saldoRef) notaTendencia = 15;
  else if (saldoRef > 0 && saldoAtualMes >= saldoRef * 0.98) notaTendencia = 8;
  else notaTendencia = 0;

  let maiorPctCategoria = 0;
  if (c.totalGastos > 0) {
    CATS.forEach((cat) => {
      // Mantém a regra original do score: sem categoria conta junto com Outros.
      const totalCat = c.catWeeks[cat].reduce((a, b) => a + b, 0)
        + (cat === 'Outros' ? c.catWeeks[SEM_CAT].reduce((a, b) => a + b, 0) : 0);
      const p = totalCat / c.totalGastos;
      if (p > maiorPctCategoria) maiorPctCategoria = p;
    });
  }
  const notaDiversificacao = maiorPctCategoria <= 0.4 ? 10 : Math.max(0, 10 - (maiorPctCategoria - 0.4) * 25);

  const total = Math.round(notaMeta + notaGasto + notaConstancia + notaTendencia + notaDiversificacao);
  return {
    total: Math.max(0, Math.min(100, total)),
    componentes: { notaMeta, notaGasto, notaConstancia, notaTendencia, notaDiversificacao },
  };
}

export function explicarScore(data: AnoData, metas: Record<string, number>, saldoInicial: number, mesId: MesId, ajustes: AjusteSaldo[] = []) {
  const idx = MESES_IDS.indexOf(mesId);
  const atual = calcularScore(data, metas, saldoInicial, mesId, ajustes);
  if (idx === 0) return { texto: 'Primeiro mês do ano — ainda não há mês anterior para comparar.', diff: 0 };
  const anteriorId = MESES_IDS[idx - 1];
  const cAnt = computeMes(data, anteriorId);
  if (cAnt.totalEntradas === 0 && cAnt.totalGastos === 0) {
    return { texto: 'O mês anterior não tem dados suficientes para comparação.', diff: 0 };
  }
  const anterior = calcularScore(data, metas, saldoInicial, anteriorId, ajustes);
  const diff = atual.total - anterior.total;
  const labels: Record<string, string> = {
    notaMeta: 'o cumprimento da meta de economia',
    notaGasto: 'o percentual da renda gasto',
    notaConstancia: 'a constância em bater a meta',
    notaTendencia: 'o crescimento do patrimônio',
    notaDiversificacao: 'a diversificação dos gastos',
  };
  let maiorMudanca: string | null = null, maiorDelta = 0;
  Object.keys(labels).forEach((k) => {
    const delta = (atual.componentes as Record<string, number>)[k] - (anterior.componentes as Record<string, number>)[k];
    if (Math.abs(delta) > Math.abs(maiorDelta)) { maiorDelta = delta; maiorMudanca = k; }
  });
  let texto: string;
  if (diff > 0) texto = `Sua nota subiu ${diff} ponto${diff === 1 ? '' : 's'}, principalmente por causa de ${labels[maiorMudanca!]}.`;
  else if (diff < 0) texto = `Sua nota caiu ${Math.abs(diff)} ponto${Math.abs(diff) === 1 ? '' : 's'}, principalmente por causa de ${labels[maiorMudanca!]}.`;
  else texto = 'Sua nota se manteve estável em relação ao mês anterior.';
  return { texto, diff };
}

export function calcularPrevisoes(data: AnoData, saldoInicial: number, mesId: MesId, ajustes: AjusteSaldo[] = []) {
  const idx = MESES_IDS.indexOf(mesId);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAtual = saldos[mesId];

  const mesesComDados = MESES_IDS.slice(0, idx + 1).filter((id) => {
    const cc = computeMes(data, id); return cc.totalEntradas > 0 || cc.totalGastos > 0;
  });
  const ultimos3 = mesesComDados.slice(-3);
  const mediaEconomia = ultimos3.length > 0
    ? ultimos3.reduce((a, id) => a + computeMes(data, id).economiaReal, 0) / ultimos3.length
    : 0;

  const saldoEm6Meses = saldoAtual + mediaEconomia * 6;
  const saldoEm12Meses = saldoAtual + mediaEconomia * 12;

  let mesesAteZerar: number | null = null;
  if (mediaEconomia < 0 && saldoAtual > 0) {
    mesesAteZerar = Math.ceil(saldoAtual / Math.abs(mediaEconomia));
  }
  return { mediaEconomia, saldoEm6Meses, saldoEm12Meses, mesesAteZerar };
}

export function calcularProgressoMeta(meta: { valorAlvo: number; valorAtual: number }, mediaEconomia: number) {
  const valorAlvo = meta.valorAlvo || 0;
  const valorAtual = meta.valorAtual || 0;
  const falta = Math.max(0, valorAlvo - valorAtual);
  const pct = valorAlvo > 0 ? Math.min(100, (valorAtual / valorAlvo) * 100) : 0;
  let mesesNecessarios: number | null = null;
  if (mediaEconomia > 0 && falta > 0) mesesNecessarios = Math.ceil(falta / mediaEconomia);
  return { falta, pct, mesesNecessarios };
}

export function formatMesAno(ym: string | null) {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  const idx = parseInt(m, 10) - 1;
  return `${['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][idx] || m} de ${y}`;
}

/** Saldo "de referência" conforme o ano exibido (corrente, passado ou futuro). */
export function saldoReferencia(saldos: Record<MesId, number>, saldoInicial: number, ano: number) {
  const now = new Date(); const anoAtual = now.getFullYear();
  if (ano === anoAtual) {
    const mesId = MESES_IDS[now.getMonth()];
    return { valor: saldos[mesId], rotulo: 'Saldo disponível', corrente: true, mesIdx: now.getMonth() };
  }
  if (ano < anoAtual) return { valor: saldos.dez, rotulo: `Saldo em dez/${ano}`, corrente: false, mesIdx: 11 };
  return { valor: saldoInicial, rotulo: `Saldo inicial de ${ano}`, corrente: false, mesIdx: 0 };
}
