import {
  MESES_IDS, MESES_NOMES, CATS, CAT_ICONS, type AnoData, type MesId, type MetaNomeada,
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
  const linhas: string[][] = [['Tipo', 'Descrição', 'Categoria', 'Semana', 'Valor']];
  const d = data[mesId];
  d.gastos.forEach((g) => linhas.push(['Gasto', g.descricao || '', g.categoria || '', `Semana ${g.semana}`, money(g.valor)]));
  d.receitas.forEach((r) => linhas.push(['Receita', r.descricao || '', '—', `Semana ${r.semana}`, money(r.valor)]));
  d.rendimentos.forEach((r) => linhas.push(['Rendimento', r.descricao || '', '—', '—', money(r.valor)]));
  const mesNome = MESES_NOMES[MESES_IDS.indexOf(mesId)];
  download(toCsv(linhas), `financeiro_${mesNome}_${ano}.csv`);
}

export function exportarCSVAnual(data: AnoData, ano: number) {
  const linhas: string[][] = [['Mês', 'Tipo', 'Descrição', 'Categoria', 'Semana', 'Valor']];
  MESES_IDS.forEach((mesId, i) => {
    const d = data[mesId]; const mesNome = MESES_NOMES[i];
    d.gastos.forEach((g) => linhas.push([mesNome, 'Gasto', g.descricao || '', g.categoria || '', `Semana ${g.semana}`, money(g.valor)]));
    d.receitas.forEach((r) => linhas.push([mesNome, 'Receita', r.descricao || '', '—', `Semana ${r.semana}`, money(r.valor)]));
    d.rendimentos.forEach((r) => linhas.push([mesNome, 'Rendimento', r.descricao || '', '—', '—', money(r.valor)]));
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
) {
  const idx = MESES_IDS.indexOf(mesId); const mesNome = MESES_NOMES[idx];
  const { totalGastos, totalEntradas, economiaReal, catWeeks } = computeMes(data, mesId);
  const saldos = computeSaldos(data, saldoInicial);
  const saldoAnterior = idx === 0 ? saldoInicial : saldos[MESES_IDS[idx - 1]];
  const score = calcularScore(data, metas, saldoInicial, mesId);
  const explicacao = explicarScore(data, metas, saldoInicial, mesId);
  const prev = calcularPrevisoes(data, saldoInicial, mesId);
  const catRows = CATS.map((cat, i) => {
    const total = catWeeks[cat].reduce((a, b) => a + b, 0);
    return total > 0 ? `<tr><td>${CAT_ICONS[i]} ${cat}</td><td style="text-align:right">${fmtVal(total)}</td></tr>` : '';
  }).join('');
  const lancRows = [
    ...data[mesId].gastos.map((g) => `<tr><td>Gasto</td><td>${esc(g.descricao || '—')}</td><td>${esc(g.categoria)}</td><td>Sem. ${g.semana}</td><td style="text-align:right;color:#ef4444">${fmtVal(g.valor)}</td></tr>`),
    ...data[mesId].receitas.map((r) => `<tr><td>Receita</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>Sem. ${r.semana}</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
    ...data[mesId].rendimentos.map((r) => `<tr><td>Rendimento</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>—</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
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
  <h2>Todos os Lançamentos</h2><table><thead><tr><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Semana</th><th style="text-align:right">Valor</th></tr></thead><tbody>${lancRows || '<tr><td colspan="5" style="color:#999">Nenhum lançamento</td></tr>'}</tbody></table>
  <div class="action-bar"><span class="title">📄 ${mesNome} ${ano}</span><div style="display:flex;gap:10px"><button class="btn-close" onclick="window.close()">← Voltar</button><button class="btn-print" onclick="window.print()">Imprimir / Salvar PDF</button></div></div>
  </body></html>`;
  const w = window.open('', '_blank');
  if (w) { w.document.write(html); w.document.close(); }
}
