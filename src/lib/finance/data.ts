import { supabase } from '@/integrations/supabase/client';
import { MESES_IDS, emptyAno, type AnoData, type Lancamento, type MesId, type MetaNomeada, type Tipo } from './constants';

export async function fetchAno(userId: string, ano: number): Promise<{
  data: AnoData;
  metas: Record<string, number>;
  metasNomeadas: MetaNomeada[];
  saldoInicial: number;
}> {
  const [lancRes, metaRes, goalRes, saldoRes] = await Promise.all([
    supabase.from('lancamentos').select('*').eq('ano', ano).eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('metas_mensais').select('*').eq('ano', ano).eq('user_id', userId),
    supabase.from('metas_nomeadas').select('*').eq('ano', ano).eq('user_id', userId).order('created_at', { ascending: true }),
    supabase.from('saldos_iniciais').select('*').eq('ano', ano).eq('user_id', userId).maybeSingle(),
  ]);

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

  let saldoInicial = 0;
  if (saldoRes.data) saldoInicial = Number(saldoRes.data.valor_inicial);

  return { data, metas, metasNomeadas, saldoInicial };
}

export async function insertLancamento(userId: string, ano: number, mes: MesId, tipo: Tipo, payload: {
  valor: number; descricao?: string; categoria?: string | null; semana?: number | null;
}) {
  const { error } = await supabase.from('lancamentos').insert({
    user_id: userId, ano, mes, tipo,
    valor: payload.valor,
    descricao: payload.descricao || '',
    categoria: payload.categoria ?? null,
    semana: payload.semana ?? null,
  });
  if (error) throw error;
}

export async function updateLancamento(id: string, payload: {
  valor: number; descricao?: string; categoria?: string | null; semana?: number | null;
}) {
  const { error } = await supabase.from('lancamentos').update({
    valor: payload.valor,
    descricao: payload.descricao || '',
    categoria: payload.categoria ?? null,
    semana: payload.semana ?? null,
  }).eq('id', id);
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
