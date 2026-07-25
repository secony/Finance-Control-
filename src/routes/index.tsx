/* eslint-disable @typescript-eslint/no-explicit-any */
import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import '@/styles/legacy.css';
import {
  MESES_IDS, MESES_NOMES, CATS, CAT_COLORS, CAT_ICONS, META_PADRAO,
  emptyAno, type AnoData, type MesId, type MetaNomeada, type Tipo,
} from '@/lib/finance/constants';
import {
  computeMes, computeSaldos, calcularScore, explicarScore, calcularPrevisoes,
  calcularProgressoMeta, formatMesAno, fmt, fmtVal, pct, esc, getMeta,
} from '@/lib/finance/logic';
import {
  fetchAno, insertLancamento, updateLancamento, deleteLancamento,
  upsertMetaMensal, deleteMetaMensal, insertGoal, updateGoal, deleteGoal,
  subscribeRealtime, translateAuthError,
} from '@/lib/finance/data';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'Controle Financeiro' },
      { name: 'description', content: 'Controle financeiro pessoal: gastos, receitas, metas e projeções mês a mês.' },
      { property: 'og:title', content: 'Controle Financeiro' },
      { property: 'og:description', content: 'Controle financeiro pessoal: gastos, receitas, metas e projeções mês a mês.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap' },
    ],
  }),
  component: FinancePage,
});

function FinancePage() {
  useEffect(() => { runApp(); return () => teardownApp(); }, []);

  return (
    <>
      <div id="splashScreen">
        <div className="splash-logo">◈</div>
        <div className="splash-brand">Controle Financeiro</div>
        <div className="splash-bar-bg"><div className="splash-bar-fill" /></div>
      </div>

      <div id="authScreen">
        <div className="auth-card">
          <div className="auth-logo">◈</div>
          <div className="auth-title">Controle Financeiro</div>
          <div className="auth-sub">Acesse sua conta para continuar</div>
          <div className="auth-tabs">
            <button className="auth-tab active" data-auth-mode="login">Entrar</button>
            <button className="auth-tab" data-auth-mode="register">Criar conta</button>
          </div>
          <div className="auth-error" id="authError" />
          <div className="form-group">
            <label className="form-label">E-mail</label>
            <input className="form-input" type="email" id="authEmail" placeholder="seu@email.com" autoComplete="email" />
          </div>
          <div className="form-group">
            <label className="form-label">Senha</label>
            <input className="form-input" type="password" id="authPass" placeholder="••••••••" autoComplete="current-password" />
          </div>
          <button className="btn-save" style={{ width: '100%', padding: '12px', fontSize: '15px', borderRadius: '10px', marginTop: '6px' }} id="authBtn">Entrar</button>
        </div>
      </div>

      <div className="shell" id="appShell">
        <header className="topbar">
          <div className="topbar-brand"><span>◈</span> Controle Financeiro</div>
          <div className="topbar-right">
            <div className="topbar-year-nav">
              <button className="year-nav-btn" data-year-delta="-1">‹</button>
              <span className="year-display" id="yearDisplay">—</span>
              <button className="year-nav-btn" data-year-delta="1">›</button>
            </div>
            <div className="user-badge">
              <div className="user-avatar" id="userAvatar">?</div>
              <span className="email-text" id="userEmail" style={{ fontSize: '12px', color: 'var(--muted)' }} />
            </div>
            <button className="btn-logout" id="logoutBtn">Sair</button>
            <button className="hamburger" id="hamburgerBtn" aria-label="Menu">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
          </div>
        </header>

        <nav className="sidebar" id="sidebar">
          <span className="sidebar-label">Visão Geral</span>
          <button className="nav-btn active" data-view="anual">Resumo Anual <span className="nav-dot" /></button>
          <span className="sidebar-label">Meses</span>
          {MESES_IDS.map((id, i) => (
            <button key={id} className="nav-btn" data-view={id}>{MESES_NOMES[i]} <span className="nav-tag loading" id={`tag-${id}`}>…</span></button>
          ))}
          <span className="sidebar-label">Planejamento</span>
          <button className="nav-btn" data-view="goals">Metas &amp; Objetivos <span className="nav-dot" /></button>
        </nav>

        <main className="main" id="mainContent">
          <section className="view active" id="view-anual">
            <div className="loading-state"><div className="spinner" /><span>Carregando dados…</span></div>
          </section>
          {MESES_IDS.map((id) => <section key={id} className="view" id={`view-${id}`} />)}
          <section className="view" id="view-goals" />
        </main>
      </div>

      {/* MODAL LANÇAMENTO */}
      <div className="modal-overlay" id="modalOverlay">
        <div className="modal">
          <h2 id="modalTitle">Novo lançamento</h2>
          <p id="modalSub" />
          <div className="modal-tabs" id="modalTabs">
            <button className="modal-tab active" data-tab="gasto">Gasto</button>
            <button className="modal-tab" data-tab="receita">Receita</button>
            <button className="modal-tab" data-tab="rendimento">Rendimento</button>
          </div>
          <div id="formGasto">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Categoria</label>
                <select className="form-select" id="fCategoria">
                  {CATS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Semana</label>
                <select className="form-select" id="fSemana">
                  <option value="1">Semana 1</option><option value="2">Semana 2</option>
                  <option value="3">Semana 3</option><option value="4">Semana 4</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Valor (R$)</label>
              <input className="form-input" type="number" id="fValorGasto" placeholder="0,00" step="0.01" min="0" />
            </div>
            <div className="form-group">
              <label className="form-label">Descrição (opcional)</label>
              <input className="form-input" type="text" id="fDescGasto" placeholder="Ex: Mercado, iFood…" />
            </div>
          </div>
          <div id="formReceita" style={{ display: 'none' }}>
            <div className="form-group">
              <label className="form-label">Descrição</label>
              <input className="form-input" type="text" id="fDescReceita" placeholder="Ex: Salário, Freela…" />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Valor (R$)</label>
                <input className="form-input" type="number" id="fValorReceita" placeholder="0,00" step="0.01" min="0" />
              </div>
              <div className="form-group">
                <label className="form-label">Semana</label>
                <select className="form-select" id="fSemanaReceita">
                  <option value="1">Semana 1</option><option value="2">Semana 2</option>
                  <option value="3">Semana 3</option><option value="4">Semana 4</option>
                </select>
              </div>
            </div>
          </div>
          <div id="formRendimento" style={{ display: 'none' }}>
            <div className="form-group">
              <label className="form-label">Descrição</label>
              <input className="form-input" type="text" id="fDescRend" placeholder="Ex: Juros da Caixa…" />
            </div>
            <div className="form-group">
              <label className="form-label">Valor (R$)</label>
              <input className="form-input" type="number" id="fValorRend" placeholder="0,00" step="0.01" min="0" />
            </div>
          </div>
          <div className="modal-actions">
            <button className="btn-cancel" id="modalCancelBtn">Cancelar</button>
            <button className="btn-save" id="btnSalvar">Salvar</button>
          </div>
        </div>
      </div>

      {/* MODAL META MENSAL */}
      <div className="modal-overlay" id="modalMetaOverlay">
        <div className="modal-meta">
          <h2 style={{ fontFamily: 'var(--font-head)', fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>Meta de Economia</h2>
          <p id="modalMetaSub" style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '22px' }} />
          <div className="form-group">
            <label className="form-label">Meta para este mês (R$)</label>
            <input className="form-input" type="number" id="fMetaValor" placeholder="500,00" step="0.01" min="0" />
          </div>
          <p style={{ fontSize: '12px', color: 'var(--muted)', marginTop: '-8px', marginBottom: '18px' }}>
            Deixe em branco para usar o padrão de R$500,00
          </p>
          <div className="modal-actions">
            <button className="btn-cancel" id="modalMetaCancelBtn">Cancelar</button>
            <button className="btn-save" id="btnSalvarMeta">Salvar meta</button>
          </div>
        </div>
      </div>

      {/* MODAL META NOMEADA */}
      <div className="modal-overlay" id="modalGoalOverlay">
        <div className="modal">
          <h2 id="modalGoalTitle">Nova meta</h2>
          <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '22px' }}>Defina um objetivo e acompanhe o progresso automaticamente</p>
          <div className="form-group">
            <label className="form-label">Nome do objetivo</label>
            <input className="form-input" type="text" id="fGoalNome" placeholder="Ex: Carro, Viagem, Notebook…" />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Valor alvo (R$)</label>
              <input className="form-input" type="number" id="fGoalAlvo" placeholder="0,00" step="0.01" min="0" />
            </div>
            <div className="form-group">
              <label className="form-label">Já guardado (R$)</label>
              <input className="form-input" type="number" id="fGoalAtual" placeholder="0,00" step="0.01" min="0" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Prazo desejado (opcional)</label>
            <input className="form-input" type="month" id="fGoalPrazo" />
          </div>
          <div className="modal-actions">
            <button className="btn-cancel" id="modalGoalCancelBtn">Cancelar</button>
            <button className="btn-save" id="btnSalvarGoal">Salvar</button>
          </div>
        </div>
      </div>

      <div className="toast" id="toast" />
    </>
  );
}

/* ============================================================
   Runtime imperativo — porta do app original (Firebase → Supabase).
   Mantém o mesmo padrão de manipulação DOM/innerHTML do arquivo
   HTML enviado; só o backend mudou.
   ============================================================ */

let teardownFns: Array<() => void> = [];
function teardownApp() { teardownFns.forEach((f) => { try { f(); } catch { /* noop */ } }); teardownFns = []; }

function runApp() {
  let uid: string | null = null;
  let currentMes: MesId | null = null;
  let currentTab: Tipo = 'gasto';
  let editingItem: { mesId: MesId; tipo: 'gastos'|'receitas'|'rendimentos'; id: string } | null = null;
  let editingMetaMes: MesId | null = null;
  let editingGoalId: string | null = null;
  let authMode: 'login' | 'register' = 'login';
  let CURRENT_YEAR = new Date().getFullYear();

  let DATA: AnoData = emptyAno();
  let METAS: Record<string, number> = {};
  let METAS_NOMEADAS: MetaNomeada[] = [];
  let saldoInicialAno: Record<number, number> = {};
  let unsubRealtime: (() => void) | null = null;
  let loadDebounce: any = null;

  const saldoInicial = () => saldoInicialAno[CURRENT_YEAR] ?? 0;

  function showToast(msg: string, type: 'success'|'error' = 'success') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg; t.className = `toast ${type} show`;
    setTimeout(() => t.classList.remove('show'), 3000);
  }

  function animateBars(container: HTMLElement) {
    requestAnimationFrame(() => {
      container.querySelectorAll<HTMLElement>('.cat-bar-fill').forEach((bar) => {
        setTimeout(() => { bar.style.width = (bar.dataset.pct || '0') + '%'; }, 80);
      });
    });
  }

  // === AUTH UI ===
  function setAuthMode(mode: 'login'|'register') {
    authMode = mode;
    (document.getElementById('authBtn') as HTMLButtonElement).textContent = mode === 'login' ? 'Entrar' : 'Criar conta';
    document.querySelectorAll('.auth-tab').forEach((t, i) => {
      t.classList.toggle('active', (i === 0 && mode === 'login') || (i === 1 && mode === 'register'));
    });
    const err = document.getElementById('authError')!; err.style.display = 'none';
  }
  async function handleAuth() {
    const email = (document.getElementById('authEmail') as HTMLInputElement).value.trim();
    const pass = (document.getElementById('authPass') as HTMLInputElement).value;
    const errEl = document.getElementById('authError')!;
    const btn = document.getElementById('authBtn') as HTMLButtonElement;
    if (!email || !pass) { errEl.textContent = 'Preencha e-mail e senha.'; errEl.style.display = 'block'; return; }
    btn.disabled = true; btn.textContent = 'Aguarde…';
    try {
      const res = authMode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password: pass })
        : await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: window.location.origin } });
      if (res.error) throw res.error;
      errEl.style.display = 'none';
    } catch (e: any) {
      errEl.textContent = translateAuthError(e?.message || String(e), e?.code);
      errEl.style.display = 'block';
      btn.disabled = false;
      btn.textContent = authMode === 'login' ? 'Entrar' : 'Criar conta';
    }
  }
  async function handleLogout() {
    if (unsubRealtime) { unsubRealtime(); unsubRealtime = null; }
    DATA = emptyAno(); METAS = {}; METAS_NOMEADAS = [];
    await supabase.auth.signOut();
  }

  // === DATA LOADING ===
  async function loadYear() {
    if (!uid) return;
    const res = await fetchAno(uid, CURRENT_YEAR);
    DATA = res.data; METAS = res.metas; METAS_NOMEADAS = res.metasNomeadas;
    // Saldo inicial: fallback = saldo final do ano anterior se já carregado
    if (res.saldoInicial > 0 || saldoInicialAno[CURRENT_YEAR] === undefined) {
      saldoInicialAno[CURRENT_YEAR] = res.saldoInicial;
    }
    // Alimenta próximo ano com saldo de dezembro
    const s = computeSaldos(DATA, saldoInicial());
    if (saldoInicialAno[CURRENT_YEAR + 1] === undefined) saldoInicialAno[CURRENT_YEAR + 1] = s['dez'];
    rerenderActive();
  }
  function scheduleReload() {
    clearTimeout(loadDebounce);
    loadDebounce = setTimeout(loadYear, 150);
  }

  function rerenderActive() {
    const active = document.querySelector('.view.active') as HTMLElement | null;
    if (!active) { renderAnual(); return; }
    const id = active.id.replace('view-', '');
    if (id === 'anual') renderAnual();
    else if (id === 'goals') { renderGoals(); renderAnual(); }
    else if (MESES_IDS.includes(id as MesId)) { renderMes(id as MesId); }
    // Atualiza tags da sidebar
    MESES_IDS.forEach((m) => {
      const tag = document.getElementById('tag-' + m);
      if (!tag) return;
      const c = computeMes(DATA, m);
      const empty = c.totalEntradas === 0 && c.totalGastos === 0;
      tag.className = empty ? 'nav-tag empty' : 'nav-tag';
      tag.textContent = empty ? '—' : '✓';
    });
  }

  function changeYear(delta: number) {
    const newYear = CURRENT_YEAR + delta;
    if (newYear > new Date().getFullYear() + 1) return;
    CURRENT_YEAR = newYear;
    document.getElementById('yearDisplay')!.textContent = String(CURRENT_YEAR);
    DATA = emptyAno(); METAS = {}; METAS_NOMEADAS = [];
    MESES_IDS.forEach((id) => {
      const tag = document.getElementById('tag-' + id);
      if (tag) { tag.className = 'nav-tag loading'; tag.textContent = '…'; }
    });
    if (unsubRealtime) { unsubRealtime(); unsubRealtime = null; }
    if (uid) unsubRealtime = subscribeRealtime(uid, scheduleReload);
    loadYear();
  }

  // === RENDER MÊS ===
  function renderMes(mesId: MesId) {
    const idx = MESES_IDS.indexOf(mesId);
    const label = MESES_NOMES[idx];
    const { totalGastos, totalReceita, totalRend, totalEntradas, economiaReal, catWeeks } = computeMes(DATA, mesId);
    const saldos = computeSaldos(DATA, saldoInicial());
    const saldoAnterior = idx === 0 ? saldoInicial() : saldos[MESES_IDS[idx - 1]];
    const saldoAtual = saldos[mesId];
    const isEmpty = totalEntradas === 0 && totalGastos === 0;

    const tag = document.getElementById('tag-' + mesId);
    if (tag) { tag.className = isEmpty ? 'nav-tag empty' : 'nav-tag'; tag.textContent = isEmpty ? '—' : '✓'; }

    const section = document.getElementById('view-' + mesId)!;
    section.innerHTML = '';
    const header = document.createElement('div');
    header.className = 'page-header';
    header.innerHTML = `<h1>${label} ${CURRENT_YEAR}</h1>
      <p>Saldo anterior: ${fmtVal(saldoAnterior)} · Saldo atual: <strong style="color:var(--accent)">${fmtVal(saldoAtual)}</strong></p>`;
    section.appendChild(header);

    const acoes = document.createElement('div');
    acoes.style.cssText = 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:24px';
    acoes.innerHTML = `<button class="btn-add-primary" data-action="openModal" data-mes="${mesId}">＋ Novo lançamento</button>` +
      (!isEmpty ? `<button class="btn-export" data-action="csv" data-mes="${mesId}">⬇ CSV</button><button class="btn-export" data-action="pdf" data-mes="${mesId}">⬇ PDF</button>` : '');
    section.appendChild(acoes);

    if (isEmpty) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'empty-state';
      emptyDiv.innerHTML = `<div class="icon">📋</div><div class="title">Nenhum lançamento ainda</div><div class="sub">${label} ${CURRENT_YEAR} ainda não tem receitas ou gastos registrados.</div>`;
      section.appendChild(emptyDiv);
      return;
    }

    const economiaPct = pct(economiaReal, totalEntradas);
    const grid = document.createElement('div');
    grid.className = 'stat-grid';
    grid.innerHTML = `
      <div class="stat-card"><span class="stat-label">Receita Total</span><span class="stat-value">${fmtVal(totalReceita)}</span></div>
      <div class="stat-card"><span class="stat-label">Rendimentos</span><span class="stat-value${totalRend > 0 ? ' green' : ''}">${totalRend > 0 ? fmtVal(totalRend) : '—'}</span></div>
      <div class="stat-card"><span class="stat-label">Total Entradas</span><span class="stat-value green">${fmtVal(totalEntradas)}</span></div>
      <div class="stat-card"><span class="stat-label">Total Gastos</span><span class="stat-value red">${fmtVal(totalGastos)}</span></div>
      <div class="stat-card"><span class="stat-label">Economia Real</span><span class="stat-value ${economiaReal >= getMeta(METAS, mesId) ? 'green' : 'red'}">${fmtVal(economiaReal)}</span><span class="stat-badge ${economiaPct >= 40 ? 'badge-green' : 'badge-red'}">${economiaPct}% da receita</span></div>
      <div class="stat-card"><span class="stat-label">Saldo Atual</span><span class="stat-value accent">${fmtVal(saldoAtual)}</span><span class="stat-sub">Anterior: ${fmtVal(saldoAnterior)}</span></div>`;
    section.appendChild(grid);

    const metaValor = getMeta(METAS, mesId);
    const metaPerc = Math.min(100, totalEntradas > 0 ? (economiaReal / metaValor) * 100 : 0);
    const metaAtingida = economiaReal >= metaValor;
    const metaCard = document.createElement('div');
    metaCard.className = `meta-card ${metaAtingida ? 'atingida' : 'nao-atingida'}`;
    metaCard.innerHTML = `
      <div class="meta-top">
        <div class="meta-info">
          <span class="meta-label">Meta de Economia — ${label} ${CURRENT_YEAR}</span>
          <span class="meta-valor ${metaAtingida ? 'green' : 'red'}">${fmtVal(metaValor)}</span>
        </div>
        <button class="meta-edit-btn" data-action="openMeta" data-mes="${mesId}">✏️ Editar meta</button>
      </div>
      <div class="meta-progress-bg">
        <div class="meta-progress-fill" data-pct="${Math.max(0, +metaPerc.toFixed(1))}"
          style="background:${metaAtingida ? 'var(--green)' : 'var(--red)'};width:0%"></div>
      </div>
      <div class="meta-sub-row">
        <span>Economia atual: <strong style="color:${metaAtingida ? 'var(--green)' : 'var(--red)'}">${fmtVal(economiaReal)}</strong></span>
        <span class="badge ${metaAtingida ? 'badge-green' : 'badge-red'}">
          ${metaAtingida ? '✓ Meta atingida' : `${Math.round(metaPerc)}% da meta`}
        </span>
      </div>`;
    section.appendChild(metaCard);

    const score = calcularScore(DATA, METAS, saldoInicial(), mesId);
    const explicacao = explicarScore(DATA, METAS, saldoInicial(), mesId);
    const scoreCor = score.total >= 70 ? 'green' : (score.total >= 40 ? 'yellow' : 'red');
    const scoreCard = document.createElement('div');
    scoreCard.className = 'score-card';
    scoreCard.innerHTML = `
      <div class="score-top">
        <div class="score-info">
          <span class="score-label">Score Financeiro — ${label} ${CURRENT_YEAR}</span>
          <span class="score-valor ${scoreCor}">${score.total}<span class="score-max">/100</span></span>
        </div>
      </div>
      <p class="score-explicacao">${esc(explicacao.texto)}</p>`;
    section.appendChild(scoreCard);

    const prev = calcularPrevisoes(DATA, saldoInicial(), mesId);
    const forecastCard = document.createElement('div');
    forecastCard.className = 'forecast-card';
    forecastCard.innerHTML = `
      <p class="section-title" style="margin-top:0">Previsões</p>
      <div class="forecast-grid">
        <div class="forecast-item"><span class="forecast-label">Saldo em 6 meses</span><span class="forecast-valor">${fmtVal(prev.saldoEm6Meses)}</span></div>
        <div class="forecast-item"><span class="forecast-label">Saldo em 12 meses</span><span class="forecast-valor">${fmtVal(prev.saldoEm12Meses)}</span></div>
        ${prev.mesesAteZerar ? `<div class="forecast-item alert"><span class="forecast-label">Atenção</span><span class="forecast-valor">Pode zerar em ${prev.mesesAteZerar} ${prev.mesesAteZerar === 1 ? 'mês' : 'meses'}</span></div>` : ''}
      </div>`;
    section.appendChild(forecastCard);

    // Cat + Weekly
    const catWeekRow = document.createElement('div');
    catWeekRow.className = 'two-col-row';
    const colCat = document.createElement('div'); colCat.className = 'col-block';
    colCat.innerHTML = `<p class="section-title">Gastos por Categoria</p>`;
    const catList = document.createElement('div'); catList.className = 'cat-list';
    CATS.forEach((cat, i) => {
      const total = catWeeks[cat].reduce((a, b) => a + b, 0);
      const perc = totalGastos > 0 ? (total / totalGastos) * 100 : 0;
      const color = CAT_COLORS[i];
      const item = document.createElement('div'); item.className = 'cat-item';
      item.innerHTML = `
        <div class="cat-header">
          <div class="cat-name-row">
            <div class="cat-icon" style="background:${color}22">${CAT_ICONS[i]}</div>
            <span class="cat-name">${cat}</span>
          </div>
          <span class="cat-amount" style="color:${total > 0 ? color : 'var(--muted)'}">${total > 0 ? fmtVal(total) : '—'}</span>
        </div>
        <div class="cat-bar-bg"><div class="cat-bar-fill" data-pct="${perc.toFixed(1)}" style="background:${color};width:0%"></div></div>`;
      catList.appendChild(item);
    });
    colCat.appendChild(catList); catWeekRow.appendChild(colCat);

    const colWeek = document.createElement('div'); colWeek.className = 'col-block';
    colWeek.innerHTML = `<p class="section-title">Breakdown Semanal</p>${window.innerWidth <= 720 ? '<p class="week-scroll-hint">← deslize para ver todas as semanas</p>' : ''}`;
    const wrap = document.createElement('div'); wrap.className = 'week-table-wrap';
    const weekTotals = [0, 1, 2, 3].map((wi) => CATS.reduce((a, c) => a + (catWeeks[c][wi] || 0), 0));
    let rows = CATS.map((cat, i) => {
      const ws = catWeeks[cat]; const tot = ws.reduce((a, b) => a + b, 0);
      return `<tr><td><div class="cat-cell"><div class="cat-dot" style="background:${CAT_COLORS[i]}"></div>${cat}</div></td>
        ${ws.map((w) => `<td class="num-cell${w > 0 ? ' has-value' : ''}">${w > 0 ? fmtVal(w) : '—'}</td>`).join('')}
        <td class="num-cell${tot > 0 ? ' has-value' : ''}">${tot > 0 ? fmtVal(tot) : '—'}</td></tr>`;
    }).join('');
    rows += `<tr class="total-row"><td>TOTAL</td>${weekTotals.map((w) => `<td class="num-cell has-value">${w > 0 ? fmtVal(w) : '—'}</td>`).join('')}<td class="num-cell has-value">${fmtVal(totalGastos)}</td></tr>`;
    wrap.innerHTML = `<table class="week-table"><thead><tr><th>Categoria</th><th>Sem. 1</th><th>Sem. 2</th><th>Sem. 3</th><th>Sem. 4</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>`;
    colWeek.appendChild(wrap); catWeekRow.appendChild(colWeek);
    section.appendChild(catWeekRow);

    // Entradas
    section.appendChild(sectionTitle('Entradas'));
    const incomeRow = document.createElement('div'); incomeRow.className = 'two-col-row';
    const colReceitas = document.createElement('div'); colReceitas.className = 'col-block';
    colReceitas.appendChild(buildIncomeBlock('RECEITAS', DATA[mesId].receitas, mesId, 'receitas'));
    incomeRow.appendChild(colReceitas);
    if (DATA[mesId].rendimentos.length > 0 || totalRend > 0) {
      const colRend = document.createElement('div'); colRend.className = 'col-block';
      colRend.appendChild(buildIncomeBlock('RENDIMENTOS', DATA[mesId].rendimentos, mesId, 'rendimentos'));
      incomeRow.appendChild(colRend);
    }
    section.appendChild(incomeRow);

    section.appendChild(sectionTitle('Gastos Detalhados'));
    section.appendChild(buildIncomeBlock('GASTOS', DATA[mesId].gastos, mesId, 'gastos'));

    setTimeout(() => {
      animateBars(section);
      section.querySelectorAll<HTMLElement>('.meta-progress-fill').forEach((bar) => { bar.style.width = (bar.dataset.pct || '0') + '%'; });
    }, 80);
  }

  function sectionTitle(text: string) {
    const p = document.createElement('p'); p.className = 'section-title'; p.textContent = text; return p;
  }

  function buildIncomeBlock(label: string, items: any[], mesId: MesId, tipo: 'gastos'|'receitas'|'rendimentos') {
    const block = document.createElement('div'); block.className = 'income-block';
    const total = items.reduce((a, r) => a + r.valor, 0);
    const totalColor = tipo === 'gastos' ? 'var(--red)' : 'var(--green)';
    block.innerHTML = `<div class="income-block-head"><span>${label}</span><span style="color:${totalColor}">${total > 0 ? fmtVal(total) : '—'}</span></div>`;
    if (items.length === 0) {
      block.innerHTML += `<div class="income-row"><span class="desc" style="color:var(--muted)">Nenhum registro</span></div>`;
    } else {
      items.forEach((r) => {
        const row = document.createElement('div'); row.className = 'income-row';
        const valColor = tipo === 'gastos' ? 'var(--red)' : 'var(--green)';
        const semTag = r.semana ? `<span class="week-tag">Sem. ${r.semana}</span>` : '';
        const catIdx = CATS.indexOf(r.categoria);
        const catColor = catIdx >= 0 ? CAT_COLORS[catIdx] : 'var(--muted)';
        const catTag = r.categoria ? `<span class="week-tag" style="color:${catColor}aa">${esc(r.categoria)}</span>` : '';
        row.innerHTML = `
          <span class="desc">${esc(r.descricao || label)}${semTag}${catTag}</span>
          <span class="val" style="color:${valColor}">${fmtVal(r.valor)}</span>
          <div class="row-actions">
            <button class="btn-row-action edit" title="Editar" data-action="editItem" data-mes="${mesId}" data-tipo="${tipo}" data-id="${r.id}">✏️</button>
            <button class="btn-row-action del" title="Excluir" data-action="delItem" data-id="${r.id}">✕</button>
          </div>`;
        block.appendChild(row);
      });
    }
    return block;
  }

  // === RENDER ANUAL ===
  function renderAnual() {
    const section = document.getElementById('view-anual')!;
    section.innerHTML = '';
    const saldos = computeSaldos(DATA, saldoInicial());
    const ultimo = [...MESES_IDS].reverse().find((id) => { const c = computeMes(DATA, id); return c.totalEntradas > 0 || c.totalGastos > 0; });
    const saldoAtualMostrado = ultimo ? saldos[ultimo] : saldoInicial();

    const header = document.createElement('div'); header.className = 'page-header';
    header.innerHTML = `<h1>Resumo Anual ${CURRENT_YEAR}</h1>
      <p>Visão consolidada de todos os meses · saldo atual <strong style="color:var(--accent)">${fmtVal(saldoAtualMostrado)}</strong></p>`;
    section.appendChild(header);

    if (saldoInicialAno[CURRENT_YEAR + 1] === undefined) saldoInicialAno[CURRENT_YEAR + 1] = saldos['dez'];

    const exportRow = document.createElement('div'); exportRow.className = 'export-row';
    exportRow.innerHTML = `<button class="btn-export" data-action="csvAnual">⬇ CSV Anual completo</button>`;
    section.appendChild(exportRow);

    let totalEntradasAnual = 0, totalGastosAnual = 0, totalEconomiaAnual = 0;
    MESES_IDS.forEach((id) => {
      const c = computeMes(DATA, id);
      totalEntradasAnual += c.totalEntradas; totalGastosAnual += c.totalGastos; totalEconomiaAnual += c.economiaReal;
    });
    const saldoAtualAnual = saldoInicial() + totalEconomiaAnual;
    const percEco = pct(totalEconomiaAnual, totalEntradasAnual);
    const mesesAtivos = MESES_IDS.filter((id) => computeMes(DATA, id).totalEntradas > 0).length;

    const grid = document.createElement('div'); grid.className = 'stat-grid';
    grid.innerHTML = `
      <div class="stat-card"><span class="stat-label">Total Entradas</span><span class="stat-value green">${fmtVal(totalEntradasAnual)}</span><span class="stat-sub">Ano até agora</span></div>
      <div class="stat-card"><span class="stat-label">Total Gastos</span><span class="stat-value red">${fmtVal(totalGastosAnual)}</span><span class="stat-sub">Média ${fmtVal(totalGastosAnual / Math.max(1, mesesAtivos))}/mês</span></div>
      <div class="stat-card"><span class="stat-label">Economia Real</span><span class="stat-value green">${fmtVal(totalEconomiaAnual)}</span><span class="stat-badge ${percEco >= 40 ? 'badge-green' : 'badge-red'}">${percEco}% da receita</span></div>
      <div class="stat-card"><span class="stat-label">Saldo Atual</span><span class="stat-value accent">${fmtVal(saldoAtualAnual)}</span><span class="stat-sub">Partindo de ${fmtVal(saldoInicial())}</span></div>`;
    section.appendChild(grid);

    const dashGrid = document.createElement('div'); dashGrid.className = 'anual-dash-grid';
    section.appendChild(dashGrid);
    const chartWrap = document.createElement('div'); chartWrap.className = 'chart-wrap';
    chartWrap.innerHTML = `<div class="chart-title">Saldo Acumulado — Evolução Mensal</div><canvas id="chartSaldo" height="120"></canvas>`;
    dashGrid.appendChild(chartWrap);
    const catCol = document.createElement('div'); catCol.className = 'anual-dash-col';
    dashGrid.appendChild(catCol);
    catCol.innerHTML = `<p class="section-title">Gastos por Categoria — Acumulado Anual</p>`;
    const catList = document.createElement('div'); catList.className = 'cat-list';
    const catTotals = CATS.map((cat) => MESES_IDS.reduce((a, id) => {
      const c = computeMes(DATA, id);
      return a + (c.catWeeks[cat] || [0,0,0,0]).reduce((x, y) => x + y, 0);
    }, 0));
    const maxCat = Math.max(...catTotals, 1);
    const totalGeral = catTotals.reduce((a, b) => a + b, 0);
    CATS.forEach((cat, i) => {
      const total = catTotals[i];
      const perc = (total / maxCat) * 100;
      const percOfTotal = totalGeral > 0 ? ((total / totalGeral) * 100).toFixed(1) : 0;
      const color = CAT_COLORS[i];
      const item = document.createElement('div'); item.className = 'cat-item';
      item.innerHTML = `
        <div class="cat-header">
          <div class="cat-name-row">
            <div class="cat-icon" style="background:${color}22">${CAT_ICONS[i]}</div>
            <div><div class="cat-name">${cat}</div><div style="font-size:11px;color:var(--muted);margin-top:2px">${percOfTotal}% dos gastos totais</div></div>
          </div>
          <span class="cat-amount" style="color:${total > 0 ? color : 'var(--muted)'}">${total > 0 ? fmtVal(total) : '—'}</span>
        </div>
        <div class="cat-bar-bg"><div class="cat-bar-fill" data-pct="${perc.toFixed(1)}" style="background:${color};width:0%"></div></div>`;
      catList.appendChild(item);
    });
    catCol.appendChild(catList);

    // Tabela detalhada
    section.appendChild(sectionTitle('Tabela Mensal Detalhada'));
    const tblWrap = document.createElement('div'); tblWrap.className = 'anual-table-wrap';
    const mesesCols = MESES_IDS.map((_, i) => MESES_NOMES[i].substring(0, 3).toUpperCase());
    const computedAll = MESES_IDS.map((id) => computeMes(DATA, id));
    const rowsDef = [
      { label: 'Receita Total', key: 'totalReceita', cls: '' },
      { label: 'Rendimentos', key: 'totalRend', cls: 'val-green' },
      { label: 'Total Entradas', key: 'totalEntradas', cls: 'val-green' },
      { label: 'Total Gastos', key: 'totalGastos', cls: 'val-red' },
      { label: 'Economia Real', key: 'economiaReal', cls: 'val-green' },
    ];
    let tableRows = rowsDef.map((r) => {
      const vals = computedAll.map((c: any) => c[r.key]);
      const tot = r.key === 'economiaReal' ? totalEconomiaAnual : vals.reduce((a, b) => a + b, 0);
      return `<tr><td>${r.label}</td>${vals.map((v) => `<td class="${r.cls} ${v !== 0 ? 'has-v' : ''}">${fmt(v)}</td>`).join('')}<td class="${r.cls} has-v">${fmtVal(tot)}</td></tr>`;
    }).join('');
    const saldoVals = MESES_IDS.map((id) => saldos[id]);
    tableRows += `<tr class="highlight-row"><td>Saldo Acumulado</td>${saldoVals.map((v) => `<td class="val-accent has-v">${fmtVal(v)}</td>`).join('')}<td class="val-accent has-v">—</td></tr>`;
    tableRows += `<tr class="section-sep"><td colspan="${MESES_IDS.length + 2}">Gastos por Categoria</td></tr>`;
    tableRows += CATS.map((cat, i) => {
      const vals = computedAll.map((c) => (c.catWeeks[cat] || [0,0,0,0]).reduce((a, b) => a + b, 0));
      const tot = vals.reduce((a, b) => a + b, 0);
      return `<tr><td><div style="display:flex;align-items:center;gap:8px"><div style="width:8px;height:8px;border-radius:50%;background:${CAT_COLORS[i]};flex-shrink:0"></div>${cat}</div></td>
        ${vals.map((v) => `<td class="${v > 0 ? 'has-v' : ''}">${fmt(v)}</td>`).join('')}<td class="${tot > 0 ? 'has-v' : ''}">${fmt(tot)}</td></tr>`;
    }).join('');
    tblWrap.innerHTML = `<table class="anual-table"><thead><tr><th>—</th>${mesesCols.map((m) => `<th>${m}</th>`).join('')}<th style="color:var(--accent)">TOTAL</th></tr></thead><tbody>${tableRows}</tbody></table>`;
    section.appendChild(tblWrap);

    // Mobile cards
    const secMobile = sectionTitle('Resumo por Mês'); secMobile.style.display = 'none'; section.appendChild(secMobile);
    const mobileCards = document.createElement('div'); mobileCards.style.cssText = 'display:none;flex-direction:column;gap:10px';
    MESES_IDS.forEach((id, i) => {
      const c = computedAll[i];
      if (c.totalEntradas === 0 && c.totalGastos === 0) return;
      const s = saldos[id];
      const card = document.createElement('div');
      card.style.cssText = 'background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:16px;cursor:pointer';
      card.dataset.gotoMes = id;
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <span style="font-family:var(--font-head);font-size:15px;font-weight:700">${MESES_NOMES[i]}</span>
          <span style="font-family:var(--font-head);font-size:13px;font-weight:700;color:var(--accent)">${fmtVal(s)}</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div style="background:var(--surface2);border-radius:8px;padding:10px">
            <div style="font-size:10px;color:var(--muted);font-weight:600;letter-spacing:.7px;text-transform:uppercase;margin-bottom:4px">Entradas</div>
            <div style="font-family:var(--font-head);font-size:14px;font-weight:700;color:var(--green)">${fmtVal(c.totalEntradas)}</div>
          </div>
          <div style="background:var(--surface2);border-radius:8px;padding:10px">
            <div style="font-size:10px;color:var(--muted);font-weight:600;letter-spacing:.7px;text-transform:uppercase;margin-bottom:4px">Gastos</div>
            <div style="font-family:var(--font-head);font-size:14px;font-weight:700;color:var(--red)">${fmtVal(c.totalGastos)}</div>
          </div>
        </div>
        <div style="margin-top:10px;display:flex;align-items:center;justify-content:space-between">
          <span style="font-size:12px;color:var(--muted)">Economia</span>
          <div style="display:flex;align-items:center;gap:8px">
            <span style="font-size:13px;font-weight:600;color:${c.economiaReal >= getMeta(METAS, id) ? 'var(--green)' : 'var(--red)'}">${fmtVal(c.economiaReal)}</span>
            <span style="font-size:10px;font-weight:600;padding:2px 7px;border-radius:20px;background:${c.economiaReal >= getMeta(METAS, id) ? 'var(--green-dim)' : 'var(--red-dim)'};color:${c.economiaReal >= getMeta(METAS, id) ? 'var(--green)' : 'var(--red)'}">
              ${c.economiaReal >= getMeta(METAS, id) ? '✓ meta' : 'meta: ' + fmtVal(getMeta(METAS, id))}
            </span>
          </div>
        </div>`;
      mobileCards.appendChild(card);
    });
    section.appendChild(mobileCards);
    const toggleMobile = () => {
      const isMobile = window.innerWidth <= 720;
      secMobile.style.display = isMobile ? '' : 'none';
      mobileCards.style.display = isMobile ? 'flex' : 'none';
    };
    toggleMobile();
    (window as any)._mobileAnualResize && window.removeEventListener('resize', (window as any)._mobileAnualResize);
    (window as any)._mobileAnualResize = toggleMobile;
    window.addEventListener('resize', toggleMobile);

    requestAnimationFrame(() => { drawChart(saldos); animateBars(section); });
  }

  function drawChart(saldos: Record<MesId, number>) {
    const canvas = document.getElementById('chartSaldo') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const isMobile = window.innerWidth <= 720;
    const filteredIds = isMobile
      ? MESES_IDS.filter((id) => { const c = computeMes(DATA, id); return c.totalEntradas > 0 || c.totalGastos > 0; })
      : [...MESES_IDS];
    const labels = filteredIds.map((id) => MESES_NOMES[MESES_IDS.indexOf(id)].substring(0, 3));
    const values = filteredIds.map((id) => saldos[id]);
    function draw() {
      const W = (canvas as HTMLCanvasElement).parentElement!.clientWidth - 40, H = 130;
      canvas!.width = W; canvas!.height = H;
      const pad = { top: 14, right: 20, bottom: 28, left: 72 };
      const iW = W - pad.left - pad.right, iH = H - pad.top - pad.bottom;
      const max = Math.max(...values, saldoInicial()) * 1.1 || 1;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i <= 4; i++) {
        const y = pad.top + iH - (iH * i / 4), v = max * i / 4;
        ctx.strokeStyle = '#2A2F45'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = '#6B7280'; ctx.font = '10px Inter'; ctx.textAlign = 'right';
        ctx.fillText('R$' + Math.round(v / 1000) + 'k', pad.left - 6, y + 3);
      }
      if (values.length < 2) return;
      const pts = values.map((v, i) => ({ x: pad.left + (i / (values.length - 1)) * iW, y: pad.top + iH - (v / max) * iH }));
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + iH);
      grad.addColorStop(0, 'rgba(124,58,237,0.28)'); grad.addColorStop(1, 'rgba(124,58,237,0)');
      ctx.beginPath(); ctx.moveTo(pts[0].x, pad.top + iH);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(pts[pts.length - 1].x, pad.top + iH); ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
      ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = '#7C3AED'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      pts.forEach((p, i) => {
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#7C3AED'; ctx.fill(); ctx.strokeStyle = '#0F1117'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#6B7280'; ctx.font = '11px Inter'; ctx.textAlign = 'center';
        ctx.fillText(labels[i], p.x, H - 6);
      });
    }
    draw();
    if ((window as any)._chartResizeHandler) window.removeEventListener('resize', (window as any)._chartResizeHandler);
    (window as any)._chartResizeHandler = draw;
    window.addEventListener('resize', draw);
  }

  // === RENDER GOALS ===
  function renderGoals() {
    const section = document.getElementById('view-goals')!;
    section.innerHTML = '';
    const header = document.createElement('div'); header.className = 'page-header';
    header.innerHTML = `<h1>Metas & Objetivos</h1><p>Acompanhe o progresso dos seus objetivos financeiros</p>`;
    section.appendChild(header);
    const acoes = document.createElement('div'); acoes.style.cssText = 'margin-bottom:24px';
    acoes.innerHTML = `<button class="btn-add-primary" data-action="openGoal">＋ Nova meta</button>`;
    section.appendChild(acoes);
    if (METAS_NOMEADAS.length === 0) {
      const empty = document.createElement('div'); empty.className = 'empty-state';
      empty.innerHTML = `<div class="icon">🎯</div><div class="title">Nenhuma meta cadastrada</div><div class="sub">Crie objetivos como carro, viagem ou reserva de emergência e acompanhe o progresso automaticamente.</div>`;
      section.appendChild(empty); return;
    }
    const mesesComDados = MESES_IDS.filter((id) => { const c = computeMes(DATA, id); return c.totalEntradas > 0 || c.totalGastos > 0; });
    const ultimoMes = mesesComDados[mesesComDados.length - 1];
    const prevGeral = ultimoMes ? calcularPrevisoes(DATA, saldoInicial(), ultimoMes) : { mediaEconomia: 0 } as any;

    const grid = document.createElement('div'); grid.className = 'goals-grid';
    METAS_NOMEADAS.forEach((meta) => {
      const prog = calcularProgressoMeta(meta, prevGeral.mediaEconomia);
      const card = document.createElement('div'); card.className = 'goal-card';
      card.innerHTML = `
        <div class="goal-top">
          <div>
            <div class="goal-nome">${esc(meta.nome)}</div>
            <div class="goal-valores">${fmtVal(meta.valorAtual || 0)} de ${fmtVal(meta.valorAlvo || 0)}</div>
          </div>
          <div class="row-actions">
            <button class="btn-row-action edit" title="Editar" data-action="editGoal" data-id="${meta.id}">✏️</button>
            <button class="btn-row-action del" title="Excluir" data-action="delGoal" data-id="${meta.id}">✕</button>
          </div>
        </div>
        <div class="meta-progress-bg"><div class="meta-progress-fill" data-pct="${prog.pct.toFixed(1)}" style="background:var(--accent);width:0%"></div></div>
        <div class="goal-sub-row">
          <span>Faltam ${fmtVal(prog.falta)}</span>
          <span>${prog.mesesNecessarios ? `~${prog.mesesNecessarios} ${prog.mesesNecessarios === 1 ? 'mês' : 'meses'} no ritmo atual` : (prog.falta <= 0 ? 'Meta concluída ✓' : 'Ritmo atual insuficiente para prever')}</span>
        </div>
        ${meta.prazoDesejado ? `<div class="goal-prazo">Prazo desejado: ${formatMesAno(meta.prazoDesejado)}</div>` : ''}`;
      grid.appendChild(card);
    });
    section.appendChild(grid);
    setTimeout(() => {
      animateBars(section);
      section.querySelectorAll<HTMLElement>('.meta-progress-fill').forEach((bar) => { bar.style.width = (bar.dataset.pct || '0') + '%'; });
    }, 80);
  }

  // === MODAL LANÇAMENTO ===
  function openModal(mesId: MesId) {
    currentMes = mesId; editingItem = null;
    const idx = MESES_IDS.indexOf(mesId);
    document.getElementById('modalTitle')!.textContent = 'Novo lançamento';
    document.getElementById('modalSub')!.textContent = MESES_NOMES[idx] + ' ' + CURRENT_YEAR;
    (document.getElementById('btnSalvar') as HTMLButtonElement).textContent = 'Salvar';
    document.querySelectorAll<HTMLButtonElement>('.modal-tab').forEach((t) => t.disabled = false);
    setModalTab('gasto'); clearModalFields();
    document.getElementById('modalOverlay')!.classList.add('open');
    setTimeout(() => (document.getElementById('fValorGasto') as HTMLInputElement).focus(), 250);
  }
  function editarItem(mesId: MesId, tipo: 'gastos'|'receitas'|'rendimentos', itemId: string) {
    const list = DATA[mesId][tipo]; const item = list.find((x) => x.id === itemId); if (!item) return;
    currentMes = mesId; editingItem = { mesId, tipo, id: itemId };
    const idx = MESES_IDS.indexOf(mesId);
    document.getElementById('modalTitle')!.textContent = 'Editar lançamento';
    document.getElementById('modalSub')!.textContent = MESES_NOMES[idx] + ' ' + CURRENT_YEAR;
    (document.getElementById('btnSalvar') as HTMLButtonElement).textContent = 'Salvar alterações';
    document.querySelectorAll<HTMLButtonElement>('.modal-tab').forEach((t) => t.disabled = true);
    clearModalFields();
    if (tipo === 'gastos') {
      setModalTab('gasto');
      (document.getElementById('fCategoria') as HTMLSelectElement).value = item.categoria || 'Alimentação';
      (document.getElementById('fSemana') as HTMLSelectElement).value = String(item.semana || 1);
      (document.getElementById('fValorGasto') as HTMLInputElement).value = String(item.valor || '');
      (document.getElementById('fDescGasto') as HTMLInputElement).value = item.descricao || '';
      (document.querySelectorAll<HTMLButtonElement>('.modal-tab')[0]).disabled = false;
    } else if (tipo === 'receitas') {
      setModalTab('receita');
      (document.getElementById('fDescReceita') as HTMLInputElement).value = item.descricao || '';
      (document.getElementById('fValorReceita') as HTMLInputElement).value = String(item.valor || '');
      (document.getElementById('fSemanaReceita') as HTMLSelectElement).value = String(item.semana || 1);
      (document.querySelectorAll<HTMLButtonElement>('.modal-tab')[1]).disabled = false;
    } else {
      setModalTab('rendimento');
      (document.getElementById('fDescRend') as HTMLInputElement).value = item.descricao || '';
      (document.getElementById('fValorRend') as HTMLInputElement).value = String(item.valor || '');
      (document.querySelectorAll<HTMLButtonElement>('.modal-tab')[2]).disabled = false;
    }
    document.getElementById('modalOverlay')!.classList.add('open');
  }
  function closeModal() { document.getElementById('modalOverlay')!.classList.remove('open'); clearModalFields(); editingItem = null; }
  function clearModalFields() {
    ['fValorGasto','fDescGasto','fValorReceita','fDescReceita','fValorRend','fDescRend'].forEach((id) => {
      const el = document.getElementById(id) as HTMLInputElement | null; if (el) el.value = '';
    });
  }
  function setModalTab(tab: Tipo) {
    currentTab = tab;
    document.querySelectorAll('.modal-tab').forEach((t, i) => t.classList.toggle('active', ['gasto','receita','rendimento'][i] === tab));
    (document.getElementById('formGasto') as HTMLElement).style.display = tab === 'gasto' ? '' : 'none';
    (document.getElementById('formReceita') as HTMLElement).style.display = tab === 'receita' ? '' : 'none';
    (document.getElementById('formRendimento') as HTMLElement).style.display = tab === 'rendimento' ? '' : 'none';
  }
  async function salvarLancamento() {
    const btn = document.getElementById('btnSalvar') as HTMLButtonElement;
    btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      let payload: any = {}; let tipoDB: Tipo = currentTab;
      if (currentTab === 'gasto') {
        const valor = parseFloat((document.getElementById('fValorGasto') as HTMLInputElement).value);
        if (!valor || valor <= 0) throw new Error('Valor inválido.');
        payload = { valor, categoria: (document.getElementById('fCategoria') as HTMLSelectElement).value, semana: parseInt((document.getElementById('fSemana') as HTMLSelectElement).value), descricao: (document.getElementById('fDescGasto') as HTMLInputElement).value || '' };
      } else if (currentTab === 'receita') {
        const valor = parseFloat((document.getElementById('fValorReceita') as HTMLInputElement).value);
        if (!valor || valor <= 0) throw new Error('Valor inválido.');
        payload = { valor, semana: parseInt((document.getElementById('fSemanaReceita') as HTMLSelectElement).value), descricao: (document.getElementById('fDescReceita') as HTMLInputElement).value || 'Receita', categoria: null };
      } else {
        const valor = parseFloat((document.getElementById('fValorRend') as HTMLInputElement).value);
        if (!valor || valor <= 0) throw new Error('Valor inválido.');
        payload = { valor, descricao: (document.getElementById('fDescRend') as HTMLInputElement).value || 'Rendimento', categoria: null, semana: null };
      }
      if (editingItem) {
        await updateLancamento(editingItem.id, payload);
        showToast('Lançamento atualizado! ✓');
      } else {
        await insertLancamento(uid!, CURRENT_YEAR, currentMes!, tipoDB, payload);
        showToast('Lançamento salvo! ✓');
      }
      closeModal();
      loadYear();
    } catch (e: any) {
      showToast(e.message || 'Erro ao salvar.', 'error');
    } finally {
      btn.disabled = false; btn.textContent = editingItem ? 'Salvar alterações' : 'Salvar';
    }
  }
  async function deletarItem(itemId: string) {
    if (!confirm('Excluir este lançamento?')) return;
    try { await deleteLancamento(itemId); showToast('Lançamento excluído.'); loadYear(); }
    catch { showToast('Erro ao excluir.', 'error'); }
  }

  // === MODAL META MENSAL ===
  function openModalMeta(mesId: MesId) {
    editingMetaMes = mesId;
    const idx = MESES_IDS.indexOf(mesId);
    document.getElementById('modalMetaSub')!.textContent = MESES_NOMES[idx] + ' ' + CURRENT_YEAR;
    (document.getElementById('fMetaValor') as HTMLInputElement).value = METAS[mesId] != null ? String(METAS[mesId]) : '';
    document.getElementById('modalMetaOverlay')!.classList.add('open');
    setTimeout(() => (document.getElementById('fMetaValor') as HTMLInputElement).focus(), 250);
  }
  function closeModalMeta() { document.getElementById('modalMetaOverlay')!.classList.remove('open'); editingMetaMes = null; }
  async function salvarMeta() {
    const btn = document.getElementById('btnSalvarMeta') as HTMLButtonElement;
    btn.disabled = true; btn.textContent = 'Salvando…';
    const mes = editingMetaMes!;
    try {
      const val = parseFloat((document.getElementById('fMetaValor') as HTMLInputElement).value);
      if (!val || val <= 0) { await deleteMetaMensal(uid!, CURRENT_YEAR, mes); const { [mes]: _, ...rest } = METAS; METAS = rest; }
      else { await upsertMetaMensal(uid!, CURRENT_YEAR, mes, val); METAS = { ...METAS, [mes]: val }; }
      closeModalMeta(); showToast('Meta salva! ✓');
      if (MESES_IDS.includes(mes)) renderMes(mes); else renderAnual();
    } catch (e: any) { showToast('Erro ao salvar meta: ' + e.message, 'error'); }
    finally { btn.disabled = false; btn.textContent = 'Salvar meta'; }
  }

  // === MODAL GOAL ===
  function openModalGoal() {
    editingGoalId = null;
    document.getElementById('modalGoalTitle')!.textContent = 'Nova meta';
    (document.getElementById('btnSalvarGoal') as HTMLButtonElement).textContent = 'Salvar';
    clearGoalFields();
    document.getElementById('modalGoalOverlay')!.classList.add('open');
    setTimeout(() => (document.getElementById('fGoalNome') as HTMLInputElement).focus(), 250);
  }
  function editarGoal(goalId: string) {
    const meta = METAS_NOMEADAS.find((g) => g.id === goalId); if (!meta) return;
    editingGoalId = goalId;
    document.getElementById('modalGoalTitle')!.textContent = 'Editar meta';
    (document.getElementById('btnSalvarGoal') as HTMLButtonElement).textContent = 'Salvar alterações';
    (document.getElementById('fGoalNome') as HTMLInputElement).value = meta.nome || '';
    (document.getElementById('fGoalAlvo') as HTMLInputElement).value = String(meta.valorAlvo || '');
    (document.getElementById('fGoalAtual') as HTMLInputElement).value = String(meta.valorAtual || '');
    (document.getElementById('fGoalPrazo') as HTMLInputElement).value = meta.prazoDesejado ? meta.prazoDesejado.substring(0, 7) : '';
    document.getElementById('modalGoalOverlay')!.classList.add('open');
  }
  function closeModalGoal() { document.getElementById('modalGoalOverlay')!.classList.remove('open'); clearGoalFields(); editingGoalId = null; }
  function clearGoalFields() {
    ['fGoalNome','fGoalAlvo','fGoalAtual','fGoalPrazo'].forEach((id) => { const el = document.getElementById(id) as HTMLInputElement | null; if (el) el.value = ''; });
  }
  async function salvarGoal() {
    const btn = document.getElementById('btnSalvarGoal') as HTMLButtonElement;
    const nome = (document.getElementById('fGoalNome') as HTMLInputElement).value.trim();
    const valorAlvo = parseFloat((document.getElementById('fGoalAlvo') as HTMLInputElement).value);
    const valorAtual = parseFloat((document.getElementById('fGoalAtual') as HTMLInputElement).value) || 0;
    const prazoRaw = (document.getElementById('fGoalPrazo') as HTMLInputElement).value;
    const prazoDesejado = prazoRaw ? `${prazoRaw}-01` : null;
    if (!nome) { showToast('Informe o nome da meta.', 'error'); return; }
    if (!valorAlvo || valorAlvo <= 0) { showToast('Informe um valor alvo válido.', 'error'); return; }
    btn.disabled = true; btn.textContent = 'Salvando…';
    try {
      if (editingGoalId) { await updateGoal(editingGoalId, { nome, valorAlvo, valorAtual, prazoDesejado }); showToast('Meta atualizada! ✓'); }
      else { await insertGoal(uid!, CURRENT_YEAR, { nome, valorAlvo, valorAtual, prazoDesejado }); showToast('Meta criada! ✓'); }
      closeModalGoal(); loadYear();
    } catch (e: any) { showToast(e.message || 'Erro ao salvar meta.', 'error'); }
    finally { btn.disabled = false; btn.textContent = editingGoalId ? 'Salvar alterações' : 'Salvar'; }
  }
  async function deletarGoal(goalId: string) {
    if (!confirm('Excluir esta meta?')) return;
    try { await deleteGoal(goalId); showToast('Meta excluída.'); loadYear(); }
    catch { showToast('Erro ao excluir.', 'error'); }
  }

  // === EXPORT ===
  function exportarCSV(mesId: MesId) {
    const linhas: string[][] = [['Tipo','Descrição','Categoria','Semana','Valor']];
    const d = DATA[mesId];
    d.gastos.forEach((g) => linhas.push(['Gasto', g.descricao || '', g.categoria || '', `Semana ${g.semana}`, g.valor.toFixed(2).replace('.', ',')]));
    d.receitas.forEach((r) => linhas.push(['Receita', r.descricao || '', '—', `Semana ${r.semana}`, r.valor.toFixed(2).replace('.', ',')]));
    d.rendimentos.forEach((r) => linhas.push(['Rendimento', r.descricao || '', '—', '—', r.valor.toFixed(2).replace('.', ',')]));
    const csv = '\uFEFF' + linhas.map((l) => l.map((c) => `"${c}"`).join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url;
    const mesNome = MESES_NOMES[MESES_IDS.indexOf(mesId)];
    a.download = `financeiro_${mesNome}_${CURRENT_YEAR}.csv`; a.click(); URL.revokeObjectURL(url);
    showToast('CSV exportado! ✓');
  }
  function exportarCSVAnual() {
    const linhas: string[][] = [['Mês','Tipo','Descrição','Categoria','Semana','Valor']];
    MESES_IDS.forEach((mesId, i) => {
      const d = DATA[mesId]; const mesNome = MESES_NOMES[i];
      d.gastos.forEach((g) => linhas.push([mesNome,'Gasto',g.descricao || '',g.categoria || '',`Semana ${g.semana}`,g.valor.toFixed(2).replace('.', ',')]));
      d.receitas.forEach((r) => linhas.push([mesNome,'Receita',r.descricao || '','—',`Semana ${r.semana}`,r.valor.toFixed(2).replace('.', ',')]));
      d.rendimentos.forEach((r) => linhas.push([mesNome,'Rendimento',r.descricao || '','—','—',r.valor.toFixed(2).replace('.', ',')]));
    });
    const csv = '\uFEFF' + linhas.map((l) => l.map((c) => `"${c}"`).join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url;
    a.download = `financeiro_${CURRENT_YEAR}_completo.csv`; a.click(); URL.revokeObjectURL(url);
    showToast('CSV anual exportado! ✓');
  }
  function exportarPDF(mesId: MesId) {
    const idx = MESES_IDS.indexOf(mesId); const mesNome = MESES_NOMES[idx];
    const { totalGastos, totalReceita: _tr, totalRend: _trd, totalEntradas, economiaReal, catWeeks } = computeMes(DATA, mesId);
    const saldos = computeSaldos(DATA, saldoInicial());
    const saldoAnterior = idx === 0 ? saldoInicial() : saldos[MESES_IDS[idx - 1]];
    const score = calcularScore(DATA, METAS, saldoInicial(), mesId);
    const explicacao = explicarScore(DATA, METAS, saldoInicial(), mesId);
    const prev = calcularPrevisoes(DATA, saldoInicial(), mesId);
    const catRows = CATS.map((cat, i) => { const total = catWeeks[cat].reduce((a, b) => a + b, 0); return total > 0 ? `<tr><td>${CAT_ICONS[i]} ${cat}</td><td style="text-align:right">${fmtVal(total)}</td></tr>` : ''; }).join('');
    const lancRows = [
      ...DATA[mesId].gastos.map((g) => `<tr><td>Gasto</td><td>${esc(g.descricao || '—')}</td><td>${esc(g.categoria)}</td><td>Sem. ${g.semana}</td><td style="text-align:right;color:#ef4444">${fmtVal(g.valor)}</td></tr>`),
      ...DATA[mesId].receitas.map((r) => `<tr><td>Receita</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>Sem. ${r.semana}</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
      ...DATA[mesId].rendimentos.map((r) => `<tr><td>Rendimento</td><td>${esc(r.descricao || '—')}</td><td>—</td><td>—</td><td style="text-align:right;color:#22c55e">${fmtVal(r.valor)}</td></tr>`),
    ].join('');
    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Financeiro ${mesNome} ${CURRENT_YEAR}</title>
    <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;padding:32px;color:#111;max-width:800px;margin:0 auto;padding-bottom:90px}h1{font-size:22px;margin-bottom:4px}p.sub{color:#666;font-size:13px;margin-bottom:24px}h2{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:#555;margin:24px 0 10px}.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}.kpi{border:1px solid #e5e7eb;border-radius:8px;padding:14px}.kpi .label{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:#888;margin-bottom:6px}.kpi .val{font-size:20px;font-weight:700}.kpi .val.green{color:#16a34a}.kpi .val.red{color:#dc2626}table{width:100%;border-collapse:collapse;font-size:13px}th{background:#f3f4f6;padding:8px 10px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;color:#555}td{padding:8px 10px;border-bottom:1px solid #f3f4f6}.action-bar{position:fixed;bottom:0;left:0;right:0;background:#fff;border-top:1px solid #e5e7eb;padding:14px 24px;display:flex;gap:12px;align-items:center;justify-content:space-between;z-index:100}.action-bar .title{font-size:14px;font-weight:600;color:#374151}.btn-close{background:none;border:1px solid #d1d5db;color:#6b7280;padding:8px 18px;border-radius:8px;font-size:14px;cursor:pointer}.btn-print{background:#7c3aed;border:none;color:#fff;padding:8px 18px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer}@media print{.action-bar{display:none}body{padding:16px}}</style></head><body>
    <h1>Controle Financeiro — ${mesNome} ${CURRENT_YEAR}</h1>
    <p class="sub">Saldo anterior: ${fmtVal(saldoAnterior)} · Saldo após este mês: ${fmtVal(saldos[mesId])}</p>
    <div class="kpis"><div class="kpi"><div class="label">Total Entradas</div><div class="val green">${fmtVal(totalEntradas)}</div></div><div class="kpi"><div class="label">Total Gastos</div><div class="val red">${fmtVal(totalGastos)}</div></div><div class="kpi"><div class="label">Economia Real</div><div class="val ${economiaReal >= 0 ? 'green' : 'red'}">${fmtVal(economiaReal)}</div></div></div>
    ${catRows ? `<h2>Gastos por Categoria</h2><table><thead><tr><th>Categoria</th><th style="text-align:right">Total</th></tr></thead><tbody>${catRows}</tbody></table>` : ''}
    <h2>Score Financeiro</h2><div class="kpis" style="grid-template-columns:1fr"><div class="kpi"><div class="label">Nota</div><div class="val ${score.total >= 70 ? 'green' : (score.total < 40 ? 'red' : '')}" style="font-size:28px">${score.total}/100</div><p style="font-size:12px;color:#666;margin-top:6px">${esc(explicacao.texto)}</p></div></div>
    <h2>Previsões</h2><table><tbody><tr><td>Saldo projetado em 6 meses</td><td style="text-align:right">${fmtVal(prev.saldoEm6Meses)}</td></tr><tr><td>Saldo projetado em 12 meses</td><td style="text-align:right">${fmtVal(prev.saldoEm12Meses)}</td></tr>${prev.mesesAteZerar ? `<tr><td style="color:#dc2626">Atenção</td><td style="text-align:right;color:#dc2626">Saldo pode zerar em ${prev.mesesAteZerar} ${prev.mesesAteZerar === 1 ? 'mês' : 'meses'}</td></tr>` : ''}</tbody></table>
    ${METAS_NOMEADAS.length ? `<h2>Metas & Objetivos</h2><table><thead><tr><th>Meta</th><th style="text-align:right">Progresso</th><th style="text-align:right">Falta</th></tr></thead><tbody>${METAS_NOMEADAS.map((m) => { const p = calcularProgressoMeta(m, prev.mediaEconomia); return `<tr><td>${esc(m.nome)}</td><td style="text-align:right">${p.pct.toFixed(0)}%</td><td style="text-align:right">${fmtVal(p.falta)}</td></tr>`; }).join('')}</tbody></table>` : ''}
    <h2>Todos os Lançamentos</h2><table><thead><tr><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Semana</th><th style="text-align:right">Valor</th></tr></thead><tbody>${lancRows || '<tr><td colspan="5" style="color:#999">Nenhum lançamento</td></tr>'}</tbody></table>
    <div class="action-bar"><span class="title">📄 ${mesNome} ${CURRENT_YEAR}</span><div style="display:flex;gap:10px"><button class="btn-close" onclick="window.close()">← Voltar</button><button class="btn-print" onclick="window.print()">Imprimir / Salvar PDF</button></div></div>
    </body></html>`;
    const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); }
  }

  // === NAV + Event delegation ===
  function initNav() {
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset.view!;
        document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
        btn.classList.add('active');
        if (MESES_IDS.includes(target as MesId)) renderMes(target as MesId);
        else if (target === 'goals') renderGoals();
        else renderAnual();
        const view = document.getElementById('view-' + target)!;
        view.classList.add('active');
        setTimeout(() => animateBars(view), 80);
        document.getElementById('sidebar')!.classList.remove('open');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    document.getElementById('hamburgerBtn')!.addEventListener('click', () => {
      document.getElementById('sidebar')!.classList.toggle('open');
    });
    // Modal overlays
    document.getElementById('modalOverlay')!.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModal(); });
    document.getElementById('modalMetaOverlay')!.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModalMeta(); });
    document.getElementById('modalGoalOverlay')!.addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModalGoal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeModal(); closeModalMeta(); closeModalGoal(); } });

    // Modal buttons
    document.getElementById('modalCancelBtn')!.addEventListener('click', closeModal);
    document.getElementById('modalMetaCancelBtn')!.addEventListener('click', closeModalMeta);
    document.getElementById('modalGoalCancelBtn')!.addEventListener('click', closeModalGoal);
    document.getElementById('btnSalvar')!.addEventListener('click', salvarLancamento);
    document.getElementById('btnSalvarMeta')!.addEventListener('click', salvarMeta);
    document.getElementById('btnSalvarGoal')!.addEventListener('click', salvarGoal);
    document.querySelectorAll<HTMLButtonElement>('.modal-tab').forEach((t) => {
      t.addEventListener('click', () => setModalTab(t.dataset.tab as Tipo));
    });

    // Delegated actions (buttons injected dynamically)
    document.getElementById('mainContent')!.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-action],[data-goto-mes]');
      if (!t) return;
      const action = t.dataset.action;
      if (t.dataset.gotoMes) { const btn = document.querySelector(`.nav-btn[data-view="${t.dataset.gotoMes}"]`) as HTMLElement; btn?.click(); return; }
      const mes = t.dataset.mes as MesId | undefined;
      if (action === 'openModal' && mes) openModal(mes);
      else if (action === 'csv' && mes) exportarCSV(mes);
      else if (action === 'pdf' && mes) exportarPDF(mes);
      else if (action === 'csvAnual') exportarCSVAnual();
      else if (action === 'openMeta' && mes) openModalMeta(mes);
      else if (action === 'editItem') editarItem(mes!, t.dataset.tipo as any, t.dataset.id!);
      else if (action === 'delItem') deletarItem(t.dataset.id!);
      else if (action === 'openGoal') openModalGoal();
      else if (action === 'editGoal') editarGoal(t.dataset.id!);
      else if (action === 'delGoal') deletarGoal(t.dataset.id!);
    });

    // Year navigation
    document.querySelectorAll<HTMLButtonElement>('[data-year-delta]').forEach((b) => {
      b.addEventListener('click', () => changeYear(parseInt(b.dataset.yearDelta!, 10)));
    });

    // Logout
    document.getElementById('logoutBtn')!.addEventListener('click', handleLogout);

    // Auth
    document.querySelectorAll<HTMLButtonElement>('.auth-tab').forEach((tb) => {
      tb.addEventListener('click', () => setAuthMode(tb.dataset.authMode as 'login'|'register'));
    });
    document.getElementById('authBtn')!.addEventListener('click', handleAuth);
    document.getElementById('authEmail')!.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') (document.getElementById('authPass') as HTMLInputElement).focus(); });
    document.getElementById('authPass')!.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') handleAuth(); });
  }

  function showAuth() {
    document.getElementById('splashScreen')!.classList.add('hidden');
    document.getElementById('authScreen')!.classList.add('visible');
    document.getElementById('appShell')!.classList.remove('visible');
  }
  function showApp(user: { id: string; email?: string | null }) {
    document.getElementById('splashScreen')!.classList.add('hidden');
    document.getElementById('authScreen')!.classList.remove('visible');
    document.getElementById('appShell')!.classList.add('visible');
    const email = user.email || '';
    document.getElementById('userEmail')!.textContent = email;
    document.getElementById('userAvatar')!.textContent = (email[0] || '?').toUpperCase();
    document.getElementById('yearDisplay')!.textContent = String(CURRENT_YEAR);
  }

  // === BOOT ===
  initNav();

  const { data: authSub } = supabase.auth.onAuthStateChange((_ev, session) => {
    if (session?.user) {
      uid = session.user.id;
      showApp({ id: uid, email: session.user.email });
      if (unsubRealtime) unsubRealtime();
      unsubRealtime = subscribeRealtime(uid, scheduleReload);
      loadYear();
    } else {
      uid = null;
      if (unsubRealtime) { unsubRealtime(); unsubRealtime = null; }
      DATA = emptyAno(); METAS = {}; METAS_NOMEADAS = [];
      showAuth();
      // Reseta botão auth
      const btn = document.getElementById('authBtn') as HTMLButtonElement;
      if (btn) { btn.disabled = false; btn.textContent = authMode === 'login' ? 'Entrar' : 'Criar conta'; }
    }
  });

  // Sessão inicial
  supabase.auth.getSession().then(({ data }) => {
    if (!data.session) showAuth();
    // se tem sessão, o onAuthStateChange já disparou
  });

  teardownFns.push(() => { authSub.subscription.unsubscribe(); if (unsubRealtime) unsubRealtime(); clearTimeout(loadDebounce); });
}
