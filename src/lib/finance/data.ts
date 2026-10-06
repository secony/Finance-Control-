import { supabase } from '@/integrations/supabase/client';
import {
  emptyAno, type AjusteSaldo, type AnoData, type Lancamento, type MesId,
  type ContaBancaria, type MetaCategoria, type MetaNomeada, type Recorrente, type Tipo,
  limitesDoMes, mesDeData, semanaDoDia,
} from './constants';

export async function fetchAno(userId: string, ano: number): Promise<{
  data: AnoData;
  metas: Record<string, number>;
  metasNomeadas: MetaNomeada[];
  metasCategorias: MetaCategoria[];
  recorrentes: Recorrente[];
  ajustes: AjusteSaldo[];
  saldoInicial: number;
}> {
  const [lancRes, metaRes, goalRes, saldoRes, catRes, recRes, ajusteRes] = await Promise.all([
    supabase.from('lancamentos').select('*').eq('ano', ano).eq('user_id', userId).order('data', { ascending: true }).order('created_at', { ascending: true }),
    supabase.from('metas_mensais').select('*').eq('ano', ano).eq('user_id', userId),
    supabase.from('metas_nomeadas').select('*').eq('ano', ano).eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('saldos_iniciais').select('*').eq('ano', ano).eq('user_id', userId).maybeSingle(),
    supabase.from('metas_categorias').select('*').eq('ano', ano).eq('user_id', userId),
    supabase.from('lancamentos_recorrentes').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('ajustes_saldo').select('*').eq('ano', ano).eq('user_id', userId).order('created_at', { ascending: true }),
  ]);
  for (const r of [lancRes, metaRes, goalRes, saldoRes, catRes, recRes, ajusteRes]) {
    if (r.error) throw new Error(r.error.message);
  }

  const data = emptyAno();
  (lancRes.data || []).forEach((row: any) => {
    const mes = row.mes as MesId;
    const lanc: Lancamento = {
      id: row.id,
      ano: row.ano,
      mes,
      tipo: row.tipo,
      categoria: row.categoria,
      semana: row.semana,
      valor: Number(row.valor),
      descricao: row.descricao || '',
      recorrenteId: row.recorrente_id ?? null,
      origem: (row.origem === 'open_finance' ? 'open_finance' : 'manual'),
      pluggyTransactionId: row.pluggy_transaction_id ?? null,
      data: row.data,
      created_at: row.created_at,
    };
    if (row.tipo === 'gasto') data[mes].gastos.push(lanc);
    else if (row.tipo === 'receita') data[mes].receitas.push(lanc);
    else data[mes].rendimentos.push(lanc);
  });

  const metas: Record<string, number> = {};
  (metaRes.data || []).forEach((m: any) => { metas[m.mes] = Number(m.valor_meta); });

  const metasNomeadas: MetaNomeada[] = (goalRes.data || []).map((g: any) => ({
    id: g.id,
    ano: g.ano,
    nome: g.nome,
    valorAlvo: Number(g.valor_alvo),
    valorAtual: Number(g.valor_atual),
    prazoDesejado: g.prazo_desejado,
    usaSaldoAtual: !!g.usa_saldo_atual,
    created_at: g.created_at,
  }));

  const metasCategorias: MetaCategoria[] = (catRes.data || []).map((m: any) => ({
    id: m.id,
    ano: m.ano,
    mes: m.mes as MesId,
    categoria: m.categoria,
    valorLimite: Number(m.valor_limite),
  }));

  const recorrentes: Recorrente[] = (recRes.data || []).map((r: any) => ({
    id: r.id,
    tipo: r.tipo,
    categoria: r.categoria,
    valor: Number(r.valor),
    descricao: r.descricao || '',
    semana: r.semana,
    ativo: !!r.ativo,
    created_at: r.created_at,
  }));

  const ajustes: AjusteSaldo[] = (ajusteRes.data || []).map((a: any) => ({
    id: a.id,
    ano: a.ano,
    mes: a.mes as MesId,
    valorInformado: Number(a.valor_informado),
    valorCalculado: Number(a.valor_calculado_na_hora),
    diferenca: Number(a.diferenca),
    motivo: a.motivo,
    created_at: a.created_at,
  }));

  const saldoInicial = saldoRes.data
    ? Number(saldoRes.data.valor_inicial)
    : await saldoDezembroAnterior(userId, ano - 1, 1);

  return { data, metas, metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial };
}

/** Saldo de dezembro de `ano`, calculado (sem gravar nada). Recursivo até 5 anos para trás. */
async function saldoDezembroAnterior(userId: string, ano: number, nivel: number): Promise<number> {
  if (nivel > 5) return 0;
  const [sRes, lRes, aRes] = await Promise.all([
    supabase.from('saldos_iniciais').select('valor_inicial').eq('user_id', userId).eq('ano', ano).maybeSingle(),
    supabase.from('lancamentos').select('tipo, valor').eq('user_id', userId).eq('ano', ano),
    supabase.from('ajustes_saldo').select('diferenca').eq('user_id', userId).eq('ano', ano),
  ]);
  for (const r of [sRes, lRes, aRes]) if (r.error) throw new Error(r.error.message);
  const temDados = !!sRes.data || (lRes.data?.length ?? 0) > 0 || (aRes.data?.length ?? 0) > 0;
  const inicial = sRes.data ? Number(sRes.data.valor_inicial)
    : temDados || nivel < 5 ? await saldoDezembroAnterior(userId, ano - 1, nivel + 1) : 0;
  const mov = (lRes.data || []).reduce((a, l: any) => a + (l.tipo === 'gasto' ? -1 : 1) * Number(l.valor), 0);
  const aj = (aRes.data || []).reduce((a, x: any) => a + Number(x.diferenca), 0);
  return inicial + mov + aj;
}

export async function insertLancamento(userId: string, ano: number, mes: MesId, tipo: Tipo, payload: {
  valor: number; descricao?: string; categoria?: string | null; semana?: number | null; recorrenteId?: string | null; data: string;
}) {
  const der = mesDeData(payload.data);
  const { error } = await supabase.from('lancamentos').insert({
    user_id: userId, ano: der.ano, mes: der.mes, tipo, data: payload.data,
    valor: payload.valor,
    descricao: payload.descricao || '',
    categoria: payload.categoria ?? null,
    semana: der.semana,
    recorrente_id: payload.recorrenteId ?? null,
  });
  if (error) throw error;
}

/* ---------- Lançamentos recorrentes (gastos fixos) ---------- */

export async function insertRecorrente(userId: string, tipo: Tipo, payload: {
  valor: number; descricao?: string; categoria?: string | null; semana?: number | null;
}): Promise<string> {
  const { data, error } = await supabase.from('lancamentos_recorrentes').insert({
    user_id: userId, tipo,
    valor: payload.valor,
    descricao: payload.descricao || '',
    categoria: payload.categoria ?? null,
    semana: payload.semana ?? null,
  }).select('id').single();
  if (error) throw error;
  return data.id as string;
}

export async function updateRecorrente(id: string, payload: Partial<{
  valor: number; descricao: string; categoria: string | null; semana: number | null; ativo: boolean;
}>) {
  const { error } = await supabase.from('lancamentos_recorrentes').update(payload).eq('id', id);
  if (error) throw error;
}

export async function deleteRecorrente(id: string) {
  const { error } = await supabase.from('lancamentos_recorrentes').delete().eq('id', id);
  if (error) throw error;
}

export async function lancarRecorrentes(userId: string, ano: number, mes: MesId, recs: Recorrente[]) {
  if (!recs.length) return;
  const { min, ultimoDia } = limitesDoMes(ano, mes);
  for (const r of recs) {
    const sem = r.semana ?? 1;
    const dia = Math.min(ultimoDia, [1, 8, 15, 22][Math.max(0, Math.min(3, sem - 1))]);
    const data = `${min.slice(0, 8)}${String(dia).padStart(2, '0')}`;
    const { error } = await supabase.from('lancamentos').insert({
      user_id: userId, ano, mes, tipo: r.tipo, data,
      valor: r.valor,
      descricao: r.descricao || '',
      categoria: r.tipo === 'gasto' ? r.categoria : null,
      semana: semanaDoDia(dia),
      recorrente_id: r.id,
    });
    // 23505 = já lançado neste mês (índice único) → sucesso silencioso.
    if (error && error.code !== '23505') throw error;
  }
}

/* ---------- Orçamento por categoria ---------- */

export async function upsertMetaCategoria(userId: string, ano: number, mes: MesId, categoria: string, valor: number) {
  const { error } = await supabase.from('metas_categorias')
    .upsert({ user_id: userId, ano, mes, categoria, valor_limite: valor }, { onConflict: 'user_id,ano,mes,categoria' });
  if (error) throw error;
}

export async function deleteMetaCategoria(userId: string, ano: number, mes: MesId, categoria: string) {
  const { error } = await supabase.from('metas_categorias').delete()
    .eq('user_id', userId).eq('ano', ano).eq('mes', mes).eq('categoria', categoria);
  if (error) throw error;
}

/* ---------- Ajustes de saldo ---------- */

export async function insertAjusteSaldo(userId: string, ano: number, mes: MesId, payload: {
  valorInformado: number; valorCalculado: number; diferenca: number; motivo: string | null;
}) {
  const { error } = await supabase.from('ajustes_saldo').insert({
    user_id: userId, ano, mes,
    valor_informado: payload.valorInformado,
    valor_calculado_na_hora: payload.valorCalculado,
    diferenca: payload.diferenca,
    motivo: payload.motivo,
  });
  if (error) throw error;
}

export async function deleteAjusteSaldo(id: string) {
  const { error } = await supabase.from('ajustes_saldo').delete().eq('id', id);
  if (error) throw error;
}

/** Recorrências ativas ainda sem lançamento correspondente no mês informado. */
export function recorrentesPendentes(recorrentes: Recorrente[], data: AnoData, mes: MesId): Recorrente[] {
  const doMes = [...data[mes].gastos, ...data[mes].receitas, ...data[mes].rendimentos];
  return recorrentes.filter((r) => {
    if (!r.ativo) return false;
    return !doMes.some((l) => (
      l.recorrenteId === r.id
      || (l.tipo === r.tipo && (l.categoria ?? null) === (r.tipo === 'gasto' ? r.categoria ?? null : null) && Math.abs(l.valor - r.valor) < 0.005)
    ));
  });
}


export async function updateLancamento(id: string, payload: {
  valor: number; descricao?: string; categoria?: string | null; semana?: number | null; data?: string;
}) {
  const upd: { valor: number; descricao: string; categoria: string | null; data?: string; ano?: number; mes?: string; semana?: number } = {
    valor: payload.valor,
    descricao: payload.descricao || '',
    categoria: payload.categoria ?? null,
  };
  if (payload.data) {
    const der = mesDeData(payload.data);
    Object.assign(upd, { data: payload.data, ano: der.ano, mes: der.mes, semana: der.semana });
  }
  const { error } = await supabase.from('lancamentos').update(upd).eq('id', id);
  if (error) throw error;
}

export async function deleteLancamento(id: string) {
  const { error } = await supabase.from('lancamentos').delete().eq('id', id);
  if (error) throw error;
}

export async function upsertMetaMensal(userId: string, ano: number, mes: MesId, valor: number) {
  const { error } = await supabase.from('metas_mensais')
    .upsert({ user_id: userId, ano, mes, valor_meta: valor }, { onConflict: 'user_id,ano,mes' });
  if (error) throw error;
}

export async function deleteMetaMensal(userId: string, ano: number, mes: MesId) {
  const { error } = await supabase.from('metas_mensais').delete()
    .eq('user_id', userId).eq('ano', ano).eq('mes', mes);
  if (error) throw error;
}

export async function insertGoal(userId: string, ano: number, payload: {
  nome: string; valorAlvo: number; valorAtual: number; prazoDesejado: string | null; usaSaldoAtual?: boolean;
}) {
  const { error } = await supabase.from('metas_nomeadas').insert({
    user_id: userId, ano,
    nome: payload.nome,
    valor_alvo: payload.valorAlvo,
    valor_atual: payload.valorAtual,
    prazo_desejado: payload.prazoDesejado,
    usa_saldo_atual: payload.usaSaldoAtual ?? false,
  });
  if (error) throw error;
}

export async function updateGoal(id: string, payload: {
  nome: string; valorAlvo: number; valorAtual: number; prazoDesejado: string | null; usaSaldoAtual?: boolean;
}) {
  const { error } = await supabase.from('metas_nomeadas').update({
    nome: payload.nome,
    valor_alvo: payload.valorAlvo,
    valor_atual: payload.valorAtual,
    prazo_desejado: payload.prazoDesejado,
    usa_saldo_atual: payload.usaSaldoAtual ?? false,
  }).eq('id', id);
  if (error) throw error;
}

export async function deleteGoal(id: string) {
  const { error } = await supabase.from('metas_nomeadas').delete().eq('id', id);
  if (error) throw error;
}

export function subscribeRealtime(userId: string, onChange: () => void) {
  const ch = supabase.channel(`user-${userId}-finance`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'metas_mensais', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'metas_nomeadas', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'saldos_iniciais', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_recorrentes', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'metas_categorias', filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ajustes_saldo', filter: `user_id=eq.${userId}` }, onChange)
    .subscribe();
  return () => { supabase.removeChannel(ch); };
}

export function translateAuthError(msg: string, code?: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials') || code === 'invalid_credentials') return 'E-mail ou senha incorretos.';
  if (m.includes('user not found')) return 'Usuário não encontrado.';
  if (m.includes('email already') || m.includes('already registered') || code === 'user_already_exists') return 'E-mail já cadastrado.';
  if (m.includes('password should be') || m.includes('weak password') || code === 'weak_password') return 'Senha fraca (mín. 6 caracteres).';
  if (m.includes('invalid email')) return 'E-mail inválido.';
  if (m.includes('email not confirmed')) return 'E-mail ainda não confirmado.';
  return 'Erro: ' + msg;
}

/* ---------- Contas bancárias (Open Finance / Pluggy) ---------- */

export async function fetchContas(userId: string): Promise<ContaBancaria[]> {
  const { data, error } = await supabase.from('contas_bancarias').select('*')
    .eq('user_id', userId).order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((c: any) => ({
    id: c.id,
    pluggyItemId: c.pluggy_item_id,
    pluggyAccountId: c.pluggy_account_id,
    instituicao: c.instituicao,
    tipoConta: c.tipo_conta,
    ultimaSincronizacao: c.ultima_sincronizacao,
    created_at: c.created_at,
  }));
}

export async function insertConta(userId: string, payload: {
  pluggyItemId: string; pluggyAccountId: string; instituicao: string; tipoConta: string | null;
}) {
  const { error } = await supabase.from('contas_bancarias').insert({
    user_id: userId,
    pluggy_item_id: payload.pluggyItemId,
    pluggy_account_id: payload.pluggyAccountId,
    instituicao: payload.instituicao,
    tipo_conta: payload.tipoConta,
  });
  if (error) throw error;
}

export async function deleteConta(id: string) {
  const { error } = await supabase.from('contas_bancarias').delete().eq('id', id);
  if (error) throw error;
}
