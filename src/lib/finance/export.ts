import {
  MESES_IDS, MESES_NOMES, CATS_VIEW, CAT_ICONS,
  type AjusteSaldo, type AnoData, type MesId, type MetaNomeada,
} from './constants';
import {
  computeMes, computeSaldos, calcularScore, explicarScore, calcularPrevisoes,
  calcularProgressoMeta, fmtVal, esc,
} from './logic';

function download(csv: string, filename: string) {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

const toCsv = (linhas: string[][]) => linhas.map((l) => l.map((c) => `"${c}"`).join(';')).join('\n');
const money = (v: number) => v.toFixed(2).replace('.', ',');

export function exportarCSV(data: AnoData, ano: number, mesId: MesId) {
  const linhas: string[][] = [['Tipo', 'Descrição', 'Categoria', 'Data', 'Valor']];
  const d = data[mesId];
  d.gastos.forEach((g) => linhas.push(['Gasto', g.descricao || '', g.categoria || '', `${g.data} (Semana ${g.semana})`, money(g.valor)]));
  d.receitas.forEach((r) => linhas.push(['Receita', r.descricao || '', '—', `${r.data} (Semana ${r.semana})`, money(r.valor)]));
  d.rendimentos.forEach((r) => linhas.push(['Rendimento', r.descricao || '', '—', r.data, money(r.valor)]));
  const mesNome = MESES_NOMES[MESES_IDS.indexOf(mesId)];
  download(toCsv(linhas), `financeiro_${mesNome}_${ano}.csv`);
}

export function exportarCSVAnual(data: AnoData, ano: number) {
  const linhas: string[][] = [['Mês', 'Tipo', 'Descrição', 'Categoria', 'Data', 'Valor']];
  MESES_IDS.forEach((mesId, i) => {
    const d = data[mesId]; const mesNome = MESES_NOMES[i];
    d.gastos.forEach((g) => linhas.push([mesNome, 'Gasto', g.descricao || '', g.categoria || '', `${g.data} (Semana ${g.semana})`, money(g.valor)]));
    d.receitas.forEach((r) => linhas.push([mesNome, 'Receita', r.descricao || '', '—', `${r.data} (Semana ${r.semana})`, money(r.valor)]));
    d.rendimentos.forEach((r) => linhas.push([mesNome, 'Rendimento', r.descricao || '', '—', r.data, money(r.valor)]));
  });
  download(toCsv(linhas), `financeiro_${ano}_completo.csv`);
}

export function exportarPDF(
  data: AnoData,
  metas: Record<string, number>,
  metasNomeadas: MetaNomeada[],
  saldoInicial: number,
  ano: number,
  mesId: MesId,
  ajustes: AjusteSaldo[] = [],
) {
  const idx = MESES_IDS.indexOf(mesId); const mesNome = MESES_NOMES[idx];
  const { totalGastos, totalEntradas, economiaReal, catWeeks } = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const saldoAnterior = idx === 0 ? saldoInicial : saldos[MESES_IDS[idx - 1]];
  const score = calcularScore(data, metas, saldoInicial, mesId, ajustes);
  const explicacao = explicarScore(data, metas, saldoInicial, mesId, ajustes);
  const prev = calcularPrevisoes(data, saldoInicial, mesId, ajustes);
  const catRows = CATS_VIEW.map((cat, i) => {
    const total = catWeeks[cat].reduce((a, b) => a + b, 0);
    return total > 0 ? `<tr><td>${CAT_ICONS[i]} ${cat}</td><td style="text-align:right">${fmtVal(total)}</td></tr>` : '';
  }).join('');
  const lancRows = [
    ...data[mesId].gastos.map((g) => `<tr><td>Gasto</td><td>${esc(g.descricao || '—')}</td><td>${esc(g.categoria)}</td><td>${g.data}</td><td style="text-align:right;color:#ef4444">${fmtVal(g.valor)}</td></tr>`),
    ...data[mesId].receitas.map((r) => `<tr><td>Receita</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>${r.data}</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
    ...data[mesId].rendimentos.map((r) => `<tr><td>Rendimento</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>${r.data}</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
  ].join('');
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Financeiro ${mesNome} ${ano}</title>
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;padding:32px;color:#111;max-width:800px;margin:0 auto;padding-bottom:90px}h1{font-size:22px;margin-bottom:4px}p.sub{color:#666;font-size:13px;margin-bottom:24px}h2{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#555;margin:24px 0 10px}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}.kpi{border:1px solid #e5e7eb;border-radius:8px;padding:14px}.kpi .label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#888;margin-bottom:6px}.kpi .val{font-size:20px;font-weight:700}.kpi .val.green{color:#16a34a}.kpi .val.red{color:#dc2626}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#f3f4f6;padding:8px 10px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#555}td{padding:8px 10px;border-bottom:1px solid #f3f4f6}.action-bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e5e7eb;padding:14px 24px;display:flex;gap:12px;align-items:center;justify-content:space-between;z-index:100}.action-bar .title{font-size:14px;font-weight:600;color:#374151}.btn-close{background:none;border:1px solid #d1d5db;color:#6b7280;padding:8px 18px;border-radius:8px;font-size:14px;cursor:pointer}.btn-print{background:#7c3aed;border:none;color:#fff;padding:8px 18px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer}@media print{.action-bar{display:none}body{padding:16px}}</style></head><body>
  <h1>Controle Financeiro — ${mesNome} ${ano}</h1>
  <p class="sub">Saldo anterior: ${fmtVal(saldoAnterior)} · Saldo após este mês: ${fmtVal(saldos[mesId])}</p>
  <div class="kpis"><div class="kpi"><div class="label">Total Entradas</div><div class="val green">${fmtVal(totalEntradas)}</div></div><div class="kpi"><div class="label">Total Gastos</div><div class="val red">${fmtVal(totalGastos)}</div></div><div class="kpi"><div class="label">Economia Real</div><div class="val ${economiaReal >= 0 ? 'green' : 'red'}">${fmtVal(economiaReal)}</div></div></div>
  ${catRows ? `<h2>Gastos por Categoria</h2><table><thead><tr><th>Categoria</th><th style="text-align:right">Total</th></tr></thead><tbody>${catRows}</tbody></table>` : ''}
  <h2>Score Financeiro</h2><div class="kpis" style="grid-template-columns:1fr"><div class="kpi"><div class="label">Nota</div><div class="val ${score.total >= 70 ? 'green' : (score.total < 40 ? 'red' : '')}" style="font-size:28px">${score.total}/100</div><p style="font-size:12px;color:#666;margin-top:6px">${esc(explicacao.texto)}</p></div></div>
  <h2>Previsões</h2><table><tbody><tr><td>Saldo projetado em 6 meses</td><td style="text-align:right">${fmtVal(prev.saldoEm6Meses)}</td></tr><tr><td>Saldo projetado em 12 meses</td><td style="text-align:right">${fmtVal(prev.saldoEm12Meses)}</td></tr>${prev.mesesAteZerar ? `<tr><td style="color:#dc2626">Atenção</td><td style="text-align:right;color:#dc2626">Saldo pode zerar em ${prev.mesesAteZerar} ${prev.mesesAteZerar === 1 ? 'mês' : 'meses'}</td></tr>` : ''}</tbody></table>
  ${metasNomeadas.length ? `<h2>Metas & Objetivos</h2><table><thead><tr><th>Meta</th><th style="text-align:right">Progresso</th><th style="text-align:right">Falta</th></tr></thead><tbody>${metasNomeadas.map((m) => { const p = calcularProgressoMeta(m, prev.mediaEconomia); return `<tr><td>${esc(m.nome)}</td><td style="text-align:right">${p.pct.toFixed(0)}%</td><td style="text-align:right">${fmtVal(p.falta)}</td></tr>`; }).join('')}</tbody></table>` : ''}
  <h2>Todos os Lançamentos</h2><table><thead><tr><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Data</th><th style="text-align:right">Valor</th></tr></thead><tbody>${lancRows || '<tr><td colspan="5" style="color:#999">Nenhum lançamento</td></tr>'}</tbody></table>
  <div class="action-bar"><span class="title">📄 ${mesNome} ${ano}</span><div style="display:flex;gap:10px"><button class="btn-close" onclick="window.close()">← Voltar</button><button class="btn-print" onclick="window.print()">Imprimir / Salvar PDF</button></div></div>
  </body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}

export function exportarPDFAnual(
  data: AnoData,
  metas: Record<string, number>,
  metasNomeadas: MetaNomeada[],
  saldoInicial: number,
  ano: number,
  ajustes: AjusteSaldo[] = [],
) {
  const computed = MESES_IDS.map((id) => computeMes(data, id));
  const saldos = computeSaldos(data, saldoInicial, ajustes);
  const totalEntradas = computed.reduce((a, c) => a + c.totalEntradas, 0);
  const totalGastos = computed.reduce((a, c) => a + c.totalGastos, 0);
  const totalEconomia = computed.reduce((a, c) => a + c.economiaReal, 0);
  const saldoFinal = saldos[MESES_IDS[11]];

  const ultimoComDados = [...MESES_IDS].reverse().find((id) => {
    const c = computeMes(data, id); return c.totalEntradas > 0 || c.totalGastos > 0;
  }) ?? MESES_IDS[0];
  const prev = calcularPrevisoes(data, saldoInicial, ultimoComDados, ajustes);

  const mesRows = MESES_IDS.map((id, i) => {
    const c = computed[i];
    if (c.totalEntradas === 0 && c.totalGastos === 0) return '';
    return `<tr><td>${MESES_NOMES[i]}</td><td style="text-align:right;color:#16a34a">${fmtVal(c.totalEntradas)}</td><td style="text-align:right;color:#dc2626">${fmtVal(c.totalGastos)}</td><td style="text-align:right;color:${c.economiaReal >= 0 ? '#16a34a' : '#dc2626'}">${fmtVal(c.economiaReal)}</td><td style="text-align:right">${fmtVal(saldos[id])}</td></tr>`;
  }).join('');

  const catTotais = CATS_VIEW.map((cat, i) => ({
    cat, icon: CAT_ICONS[i],
    total: computed.reduce((a, c) => a + (c.catWeeks[cat] || [0, 0, 0, 0]).reduce((x, y) => x + y, 0), 0),
  })).filter((c) => c.total > 0).sort((a, b) => b.total - a.total);

  const catRows = catTotais.map((c) =>
    `<tr><td>${c.icon} ${c.cat}</td><td style="text-align:right">${fmtVal(c.total)}</td><td style="text-align:right">${totalGastos > 0 ? Math.round(c.total / totalGastos * 100) : 0}%</td></tr>`).join('');

  const metasRows = MESES_IDS.map((id, i) => {
    const c = computed[i];
    if (c.totalEntradas === 0 && c.totalGastos === 0) return '';
    const meta = metas[id];
    if (meta == null) return '';
    const ok = c.economiaReal >= meta;
    return `<tr><td>${MESES_NOMES[i]}</td><td style="text-align:right">${fmtVal(meta)}</td><td style="text-align:right;color:${ok ? '#16a34a' : '#dc2626'}">${ok ? 'Batida' : 'Não batida'}</td></tr>`;
  }).join('');

  const ajusteRows = ajustes.map((a) =>
    `<tr><td>${MESES_NOMES[MESES_IDS.indexOf(a.mes)]}</td><td style="text-align:right">${fmtVal(a.valorInformado)}</td><td style="text-align:right">${fmtVal(a.valorCalculado)}</td><td style="text-align:right;color:${a.diferenca >= 0 ? '#16a34a' : '#dc2626'}">${fmtVal(a.diferenca)}</td><td>${esc(a.motivo || '—')}</td></tr>`).join('');

  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Financeiro ${ano}</title>
  <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;padding:32px;color:#111;max-width:800px;margin:0 auto;padding-bottom:90px}h1{font-size:22px;margin-bottom:4px}p.sub{color:#666;font-size:13px;margin-bottom:24px}h2{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#555;margin:24px 0 10px}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}.kpi{border:1px solid #e5e7eb;border-radius:8px;padding:14px}.kpi .label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#888;margin-bottom:6px}.kpi .val{font-size:20px;font-weight:700}.kpi .val.green{color:#16a34a}.kpi .val.red{color:#dc2626}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#f3f4f6;padding:8px 10px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#555}td{padding:8px 10px;border-bottom:1px solid #f3f4f6}.action-bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e5e7eb;padding:14px 24px;display:flex;gap:12px;align-items:center;justify-content:space-between;z-index:100}.action-bar .title{font-size:14px;font-weight:600;color:#374151}.btn-close{background:none;border:1px solid #d1d5db;color:#6b7280;padding:8px 18px;border-radius:8px;font-size:14px;cursor:pointer}.btn-print{background:#7c3aed;border:none;color:#fff;padding:8px 18px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer}@media print{.action-bar{display:none}body{padding:16px}}</style></head><body>
  <h1>Controle Financeiro — Relatório Anual ${ano}</h1>
  <p class="sub">Saldo inicial: ${fmtVal(saldoInicial)} · Saldo ao final do ano: ${fmtVal(saldoFinal)}</p>
  <div class="kpis"><div class="kpi"><div class="label">Entradas no ano</div><div class="val green">${fmtVal(totalEntradas)}</div></div><div class="kpi"><div class="label">Gastos no ano</div><div class="val red">${fmtVal(totalGastos)}</div></div><div class="kpi"><div class="label">Economia no ano</div><div class="val ${totalEconomia >= 0 ? 'green' : 'red'}">${fmtVal(totalEconomia)}</div></div></div>
  <h2>Evolução mês a mês</h2><table><thead><tr><th>Mês</th><th style="text-align:right">Entradas</th><th style="text-align:right">Gastos</th><th style="text-align:right">Economia</th><th style="text-align:right">Saldo</th></tr></thead><tbody>${mesRows || '<tr><td colspan="5" style="color:#999">Nenhum mês com lançamentos</td></tr>'}</tbody></table>
  ${catRows ? `<h2>Maiores categorias de gasto</h2><table><thead><tr><th>Categoria</th><th style="text-align:right">Total</th><th style="text-align:right">%</th></tr></thead><tbody>${catRows}</tbody></table>` : ''}
  ${metasRows ? `<h2>Metas mensais</h2><table><thead><tr><th>Mês</th><th style="text-align:right">Meta</th><th style="text-align:right">Situação</th></tr></thead><tbody>${metasRows}</tbody></table>` : ''}
  ${metasNomeadas.length ? `<h2>Metas &amp; Objetivos</h2><table><thead><tr><th>Meta</th><th style="text-align:right">Alvo</th><th style="text-align:right">Progresso</th><th style="text-align:right">Falta</th></tr></thead><tbody>${metasNomeadas.map((m) => { const p = calcularProgressoMeta(m, prev.mediaEconomia); return `<tr><td>${esc(m.nome)}</td><td style="text-align:right">${fmtVal(m.valorAlvo)}</td><td style="text-align:right">${p.pct.toFixed(0)}%</td><td style="text-align:right">${fmtVal(p.falta)}</td></tr>`; }).join('')}</tbody></table>` : ''}
  ${ajusteRows ? `<h2>Ajustes de saldo</h2><table><thead><tr><th>Mês</th><th style="text-align:right">Informado</th><th style="text-align:right">Calculado</th><th style="text-align:right">Diferença</th><th>Motivo</th></tr></thead><tbody>${ajusteRows}</tbody></table>` : ''}
  <div class="action-bar"><span class="title">📄 Relatório Anual ${ano}</span><div style="display:flex;gap:10px"><button class="btn-close" onclick="window.close()">← Voltar</button><button class="btn-print" onclick="window.print()">Imprimir / Salvar PDF</button></div></div>
  </body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}
