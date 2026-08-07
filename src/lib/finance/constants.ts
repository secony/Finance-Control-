export const MESES_IDS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'] as const;
export type MesId = typeof MESES_IDS[number];
export const MESES_NOMES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
export const CATS = ['Alimentação','Transporte','Lazer','Saúde','Educação','Moradia','Roupas','Outros','Rendimento'];
export const CAT_COLORS = ['#F97316','#3B82F6','#EC4899','#22C55E','#A855F7','#F59E0B','#14B8A6','#6B7280','#10B981'];
export const CAT_ICONS = ['🍽️','🚌','🎮','❤️','📚','🏠','👕','📦','💰'];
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
