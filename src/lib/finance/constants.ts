export const MESES_IDS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'] as const;
export type MesId = typeof MESES_IDS[number];
export const MESES_NOMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
/** Categorias de GASTO. Rendimento não é categoria de gasto (é tipo de entrada). */
export const CATS = ['Alimentação','Transporte','Lazer','Saúde','Educação','Moradia','Roupas','Outros'];
/** Rótulo para gastos sem categoria — linha própria nas visões (não entra em "Outros"). */
export const SEM_CAT = 'Sem categoria';
/** Categorias exibidas em tabelas/barras: CATS + "Sem categoria" (mesmo índice das cores/ícones). */
export const CATS_VIEW = [...CATS, SEM_CAT];
export const CAT_COLORS = ['#F97316','#3B82F6','#EC4899','#22C55E','#A855F7','#F59E0B','#14B8A6','#6B7280','#9CA3AF'];
export const CAT_ICONS = ['🍽️','🚌','🎮','❤️','📚','🏠','👕','📦','❔'];
export const META_PADRAO = 500;

export type Tipo = 'gasto' | 'receita' | 'rendimento';

export interface Lancamento {
  id: string;
  ano: number;
  mes: MesId;
  tipo: Tipo;
  categoria: string | null;
  semana: number | null;
  valor: number;
  descricao: string;
  recorrenteId: string | null;
  origem: 'manual' | 'open_finance';
  pluggyTransactionId: string | null;
  /** Data real da transação (AAAA-MM-DD). */
  data: string;
  created_at: string;
}

export interface ContaBancaria {
  id: string;
  pluggyItemId: string;
  pluggyAccountId: string;
  instituicao: string;
  tipoConta: string | null;
  ultimaSincronizacao: string | null;
  created_at: string;
}


export interface Recorrente {
  id: string;
  tipo: Tipo;
  categoria: string | null;
  valor: number;
  descricao: string;
  semana: number | null;
  ativo: boolean;
  created_at: string;
}

export interface MetaCategoria {
  id: string;
  ano: number;
  mes: MesId;
  categoria: string;
  valorLimite: number;
}

export interface AjusteSaldo {
  id: string;
  ano: number;
  mes: MesId;
  valorInformado: number;
  valorCalculado: number;
  diferenca: number;
  motivo: string | null;
  created_at: string;
}


export interface MetaNomeada {
  id: string;
  ano: number;
  nome: string;
  valorAlvo: number;
  valorAtual: number;
  prazoDesejado: string | null;
  usaSaldoAtual: boolean;
  created_at: string;
}

export interface MesData {
  gastos: Lancamento[];
  receitas: Lancamento[];
  rendimentos: Lancamento[];
}

export type AnoData = Record<MesId, MesData>;

export function emptyAno(): AnoData {
  const d = {} as AnoData;
  MESES_IDS.forEach((m) => { d[m] = { gastos: [], receitas: [], rendimentos: [] }; });
  return d;
}

export function semanaDoDia(dia: number): number {
  return Math.min(4, Math.floor((dia - 1) / 7) + 1);
}
export function mesDeData(iso: string): { ano: number; mes: MesId; semana: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { ano: y, mes: MESES_IDS[m - 1], semana: semanaDoDia(d) };
}
const pad = (n: number) => String(n).padStart(2, '0');
export function hojeISO(): string {
  const n = new Date(); return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}
export function limitesDoMes(ano: number, mes: MesId) {
  const m = MESES_IDS.indexOf(mes) + 1;
  const ult = new Date(ano, m, 0).getDate();
  return { min: `${ano}-${pad(m)}-01`, max: `${ano}-${pad(m)}-${pad(ult)}`, ultimoDia: ult };
}
export function dataPadrao(ano: number, mes: MesId): string {
  const h = hojeISO(); const { min, max } = limitesDoMes(ano, mes);
  return h >= min && h <= max ? h : min;
}
export function ordenarPorData<T extends { item: Lancamento }>(arr: T[]): T[] {
  return [...arr].sort((a, b) => a.item.data === b.item.data
    ? (a.item.created_at < b.item.created_at ? 1 : -1)
    : (a.item.data < b.item.data ? 1 : -1));
}
export function dataCurtaLanc(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
}
