// Integração com a API da Pluggy (Open Finance). Servidor apenas.
const PLUGGY_API = 'https://api.pluggy.ai';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;

export interface PluggyAccount {
  id: string;
  name: string;
  type: string;
  subtype: string | null;
  number: string | null;
}

export interface TransacaoImportada {
  descricao: string;
  valor: number;
  tipo: 'gasto' | 'receita';
  data: string;
}

export interface SyncResult {
  contaId: string;
  instituicao: string;
  importados: number;
  ignorados: number;
  transacoes: TransacaoImportada[];
  erro?: string;
}

export async function pluggyApiKey(): Promise<string> {
  const clientId = process.env['PLUGGY_CLIENT_ID'];
  const clientSecret = process.env['PLUGGY_CLIENT_SECRET'];
  if (!clientId || !clientSecret) {
    throw new Error('Credenciais da Pluggy não configuradas (PLUGGY_CLIENT_ID / PLUGGY_CLIENT_SECRET).');
  }
  const res = await fetch(`${PLUGGY_API}/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clientId, clientSecret }),
  });
  if (!res.ok) throw new Error(`Falha ao autenticar na Pluggy (${res.status}).`);
  const json = (await res.json()) as { apiKey: string };
  return json.apiKey;
}

export async function pluggyGet<T>(apiKey: string, pathOrUrl: string): Promise<T> {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${PLUGGY_API}${pathOrUrl}`;
  const res = await fetch(url, { headers: { 'X-API-KEY': apiKey } });
  if (!res.ok) {
    let detalhe = '';
    try {
      const body = (await res.json()) as { message?: string };
      if (body?.message) detalhe = ` — ${body.message}`;
    } catch {
      /* corpo não-JSON */
    }
    throw new Error(`Pluggy respondeu ${res.status}${detalhe}.`);
  }
  return (await res.json()) as T;
}

interface PluggyTransacao {
  id: string;
  date: string;
  amount: number;
  type?: string;
  description?: string;
}

/**
 * Busca transações de uma conta usando o endpoint v2 (cursor pagination).
 * O v2 não aceita from/to/pageSize — filtramos pela data localmente.
 */
export async function buscarTransacoes(
  apiKey: string,
  accountId: string,
  desde: Date,
): Promise<PluggyTransacao[]> {
  const todas: PluggyTransacao[] = [];
  let url: string | null = `/v2/transactions?accountId=${accountId}`;
  let paginas = 0;

  while (url && paginas < 20) {
    const page: { results?: PluggyTransacao[]; next?: string | null } = await pluggyGet(apiKey, url);
    const results = page.results || [];
    todas.push(...results);
    paginas += 1;
    // resultados vêm do mais recente para o mais antigo: paramos quando ultrapassamos a janela
    const maisAntiga = results[results.length - 1];
    if (maisAntiga && new Date(maisAntiga.date).getTime() < desde.getTime()) break;
    url = page.next ?? null;
  }

  return todas.filter((t) => new Date(t.date).getTime() >= desde.getTime());
}


/** Contas disponíveis em um item já conectado no Pluggy. */
export async function listarContasDoItem(itemId: string): Promise<{
  instituicao: string;
  contas: PluggyAccount[];
}> {
  const apiKey = await pluggyApiKey();
  const item = await pluggyGet<{ connector?: { name?: string } }>(apiKey, `/items/${itemId}`);
  const accounts = await pluggyGet<{ results: any[] }>(apiKey, `/accounts?itemId=${itemId}`);
  return {
    instituicao: item.connector?.name || 'Instituição',
    contas: (accounts.results || []).map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      subtype: a.subtype ?? null,
      number: a.number ?? null,
    })),
  };
}

export function semanaDoDia(dia: number): number {
  return Math.min(4, Math.floor((dia - 1) / 7) + 1);
}

/**
 * Exceção pontual: descrições de correção monetária / crédito de juros são
 * rendimentos (tipo e categoria "Rendimento"). Todo o resto vem sem categoria.
 */
export function isRendimentoAutomatico(descricao: string): boolean {
  const norm = descricao
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
  return norm.includes('CORRECAO MONETARIA') || norm.includes('JUROS');
}

export function categoriaAutomatica(descricao: string): string | null {
  return isRendimentoAutomatico(descricao) ? 'Rendimento' : null;
}

interface PluggyItem {
  status?: string;
  executionStatus?: string;
  error?: { message?: string } | null;
}

function mensagemStatus(status: string, item: PluggyItem): string {
  const msgs: Record<string, string> = {
    UPDATING: 'O banco ainda está atualizando, tente novamente em instantes.',
    LOGIN_ERROR: 'As credenciais do banco expiraram. Reconecte a conta no Pluggy.',
    WAITING_USER_INPUT: 'O banco pediu uma confirmação (MFA). Conclua a autorização no Pluggy e tente de novo.',
    WAITING_USER_ACTION: 'O banco pediu uma ação sua. Conclua a autorização no Pluggy e tente de novo.',
    ERROR: item.error?.message || 'O Pluggy não conseguiu acessar a conta no momento.',
  };
  return msgs[status] || `conexão indisponível (status ${status}).`;
}

/**
 * Força o item a buscar dados novos no banco (PATCH /items/:id) e aguarda
 * o status voltar para UPDATED. Lança erro claro se estourar o timeout.
 */
export async function atualizarItemPluggy(
  apiKey: string,
  itemId: string,
  timeoutMs = 30000,
): Promise<PluggyItem> {
  const res = await fetch(`${PLUGGY_API}/items/${itemId}`, {
    method: 'PATCH',
    headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!res.ok && res.status !== 400) {
    let detalhe = '';
    try {
      const body = (await res.json()) as { message?: string };
      if (body?.message) detalhe = ` — ${body.message}`;
    } catch { /* corpo não-JSON */ }
    throw new Error(`Não foi possível atualizar a conexão com o banco (${res.status}${detalhe}).`);
  }

  const limite = Date.now() + timeoutMs;
  let item: PluggyItem = {};
  while (Date.now() < limite) {
    await new Promise((r) => setTimeout(r, 3000));
    item = await pluggyGet<PluggyItem>(apiKey, `/items/${itemId}`);
    const status = item.status || '';
    if (status === 'UPDATED') return item;
    if (status && status !== 'UPDATING' && status !== 'CREATED' && status !== 'CREATING') {
      throw new Error(mensagemStatus(status, item));
    }
  }
  throw new Error('O banco ainda está atualizando, tente novamente em instantes.');
}


interface ContaRow {
  id: string;
  user_id: string;
  pluggy_item_id: string;
  pluggy_account_id: string;
  instituicao: string;
  tipo_conta: string | null;
  ultima_sincronizacao: string | null;
}

/** Sincroniza as contas informadas, inserindo lançamentos ainda não importados. */
export async function sincronizarContas(contas: ContaRow[]): Promise<SyncResult[]> {
  if (!contas.length) return [];
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const apiKey = await pluggyApiKey();
  const results: SyncResult[] = [];

  for (const conta of contas) {
    const base: SyncResult = {
      contaId: conta.id, instituicao: conta.instituicao, importados: 0, ignorados: 0, transacoes: [],
    };
    try {
      // força o banco a enviar o extrato mais recente antes de ler
      await atualizarItemPluggy(apiKey, conta.pluggy_item_id);

      // A Pluggy pode disponibilizar hoje uma transação cuja data bancária é
      // anterior à última sincronização. Releia sempre a janela regulatória e
      // deixe pluggy_transaction_id fazer a deduplicação, evitando perder esses
      // lançamentos entregues com atraso.
      const seteDiasAtras = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const ultimaSincronizacao = conta.ultima_sincronizacao
        ? new Date(conta.ultima_sincronizacao)
        : null;
      const desde = ultimaSincronizacao && ultimaSincronizacao < seteDiasAtras
        ? ultimaSincronizacao
        : seteDiasAtras;
      const txs = await buscarTransacoes(apiKey, conta.pluggy_account_id, desde);


      if (txs.length) {
        const ids = txs.map((t) => t.id as string);
        const { data: existentes } = await supabaseAdmin
          .from('lancamentos')
          .select('pluggy_transaction_id')
          .in('pluggy_transaction_id', ids);
        const jaImportados = new Set((existentes || []).map((r: any) => r.pluggy_transaction_id));

        const novos = txs
          .filter((t) => !jaImportados.has(t.id))
          .map((t) => {
            const dataLocal = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t.date));
            const [yy, mm, dd] = dataLocal.split('-').map(Number);
            const amount = Number(t.amount) || 0;
            const isGasto = typeof t.type === 'string'
              ? String(t.type).toUpperCase() === 'DEBIT'
              : amount < 0;
            const descricao = (t.description as string) || 'Transação importada';
            const rendAuto = !isGasto && isRendimentoAutomatico(descricao);
            return {
              user_id: conta.user_id,
              ano: yy,
              mes: MESES[mm - 1],
              data: dataLocal,
              tipo: isGasto ? 'gasto' : rendAuto ? 'rendimento' : 'receita',
              // Regra de rendimento vale só para créditos; débito com "JUROS" segue gasto sem categoria.
              categoria: rendAuto ? 'Rendimento' : null,
              semana: semanaDoDia(dd),
              valor: Math.abs(amount),
              descricao,
              origem: 'open_finance',
              pluggy_transaction_id: t.id as string,
              _data: t.date,
            };
          });

        base.ignorados = txs.length - novos.length;
        if (novos.length) {
          const linhas = novos.map(({ _data, ...rest }) => rest);
          let inseridos = novos;
          const { error } = await supabaseAdmin.from('lancamentos').insert(linhas as any);
          if (error) {
            if (error.code !== '23505') throw new Error(error.message);
            // Outra sincronização inseriu parte do lote ao mesmo tempo: insere um a um, ignorando duplicatas.
            inseridos = [];
            for (let i = 0; i < linhas.length; i++) {
              const { error: e1 } = await supabaseAdmin.from('lancamentos').insert(linhas[i] as any);
              if (!e1) inseridos.push(novos[i]);
              else if (e1.code !== '23505') throw new Error(e1.message);
            }
            base.ignorados += novos.length - inseridos.length;
          }
          base.importados = inseridos.length;
          base.transacoes = inseridos.map((n) => ({
            descricao: n.descricao,
            valor: n.valor,
            tipo: n.tipo as 'gasto' | 'receita',
            data: n._data,
          }));
        }
      }

      await supabaseAdmin
        .from('contas_bancarias')
        .update({ ultima_sincronizacao: new Date().toISOString() })
        .eq('id', conta.id);
    } catch (e) {
      base.erro = (e as Error).message;
    }
    results.push(base);
  }

  return results;
}

/** Sincroniza todas as contas de um usuário (ou de todos, se userId for nulo). */
export async function sincronizarTodas(userId: string | null): Promise<SyncResult[]> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  let q = supabaseAdmin.from('contas_bancarias').select('*');
  if (userId) q = q.eq('user_id', userId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return sincronizarContas((data || []) as unknown as ContaRow[]);
}
