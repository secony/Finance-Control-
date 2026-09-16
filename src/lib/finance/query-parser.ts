import { CATS, MESES_IDS, MESES_NOMES, type MesId, type Tipo } from './constants';

/**
 * Interface estável entre "texto livre" e "consulta estruturada".
 * O parser regex é o fast-path; um LLM pode gerar este mesmo objeto.
 */
export type JanelaTempo =
  | { kind: 'hoje' }
  | { kind: 'ontem' }
  | { kind: 'semana' }
  | { kind: 'mesCorrente' }
  | { kind: 'mesPassado' }
  | { kind: 'mes'; mes: MesId }
  | { kind: 'trimestre' }
  | { kind: 'ano' }
  | { kind: 'ultimosNDias'; n: number }
  | { kind: 'intervalo'; inicio: string; fim: string };

export type Agregacao =
  | 'soma' | 'contagem' | 'maior' | 'menor' | 'media' | 'percentual' | 'saldo' | 'ranking';

export type Escopo = 'lancamentos' | 'metas' | 'orcamento' | 'recorrentes';

export interface ConsultaFinanceira {
  escopo: Escopo;
  agregacao: Agregacao;
  tipos: Tipo[];
  categorias: string[] | null;
  excluirCategorias?: string[];
  textoLivre?: string | null;
  janela: JanelaTempo;
  compararCom?: JanelaTempo;
  metaNome?: string | null;
}

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Sinônimos livres → categoria oficial das CATS. */
const CAT_SINONIMOS: Record<string, string> = {
  comida: 'Alimentação',
  alimentacao: 'Alimentação',
  mercado: 'Alimentação',
  supermercado: 'Alimentação',
  restaurante: 'Alimentação',
  ifood: 'Alimentação',
  transporte: 'Transporte',
  uber: 'Transporte',
  onibus: 'Transporte',
  gasolina: 'Transporte',
  combustivel: 'Transporte',
  lazer: 'Lazer',
  diversao: 'Lazer',
  saude: 'Saúde',
  medico: 'Saúde',
  farmacia: 'Saúde',
  educacao: 'Educação',
  faculdade: 'Educação',
  curso: 'Educação',
  escola: 'Educação',
  moradia: 'Moradia',
  aluguel: 'Moradia',
  casa: 'Moradia',
  roupa: 'Roupas',
  roupas: 'Roupas',
  vestuario: 'Roupas',
  outros: 'Outros',
  rendimento: 'Rendimento',
  rendimentos: 'Rendimento',
  juros: 'Rendimento',
};

/** Estabelecimentos comuns que viram busca por descrição. */
const ESTABELECIMENTOS = [
  'amazon', 'netflix', 'spotify', 'ifood', 'uber', 'rappi', 'mercado livre',
  'magalu', 'shopee', 'aliexpress', 'disney', 'hbo', 'max', 'apple', 'google',
  'steam', 'pix', 'posto', 'padaria', 'academia',
];

function acharCategorias(t: string): string[] {
  const achadas: string[] = [];
  for (const cat of CATS) {
    if (t.includes(norm(cat))) achadas.push(cat);
  }
  for (const [k, v] of Object.entries(CAT_SINONIMOS)) {
    if (new RegExp(`\\b${k}\\b`).test(t) && !achadas.includes(v)) achadas.push(v);
  }
  return achadas;
}

function acharMes(t: string): MesId | null {
  for (let i = 0; i < MESES_IDS.length; i++) {
    const nome = norm(MESES_NOMES[i]);
    const abrev = MESES_IDS[i];
    if (new RegExp(`\\b${nome}\\b`).test(t) || new RegExp(`\\b${abrev}\\b`).test(t)) {
      return MESES_IDS[i];
    }
  }
  return null;
}

function acharJanela(t: string): JanelaTempo | null {
  if (/\bontem\b/.test(t)) return { kind: 'ontem' };
  if (/\bhoje\b/.test(t)) return { kind: 'hoje' };
  const nDias = t.match(/\bultimos?\s+(\d{1,3})\s+dias?\b/);
  if (nDias) return { kind: 'ultimosNDias', n: Math.max(1, parseInt(nDias[1], 10)) };
  if (/\b(mes\s+passado|mes\s+anterior)\b/.test(t)) return { kind: 'mesPassado' };
  if (/\b(trimestre|ultimos?\s+3\s+meses)\b/.test(t)) return { kind: 'trimestre' };
  if (/\b(essa|esta|nessa|nesta|ultima|últim\w*)\s+semana\b/.test(t) || /\bsemana\b/.test(t)) {
    return { kind: 'semana' };
  }
  const mes = acharMes(t);
  if (mes) return { kind: 'mes', mes };
  if (/\b(esse|este|nesse|neste|do)\s+mes\b/.test(t) || /\bmes\b/.test(t)) {
    return { kind: 'mesCorrente' };
  }
  if (/\b(esse|este|nesse|neste|do|no)\s+ano\b/.test(t) || /\bano\b/.test(t)) {
    return { kind: 'ano' };
  }
  return null;
}

function acharTipos(t: string): Tipo[] | null {
  if (/\b(gastei|gasto|gastos|gastou|saida|saidas|despesa|despesas|paguei)\b/.test(t)) {
    return ['gasto'];
  }
  if (/\b(rendimento|rendimentos|rendeu|juros)\b/.test(t)) return ['rendimento'];
  if (/\b(entrou|entrada|entradas|recebi|receita|receitas|ganhei|ganho)\b/.test(t)) {
    return ['receita', 'rendimento'];
  }
  return null;
}

function acharAgregacao(t: string): Agregacao | null {
  if (/\b(ranking|top\s+categorias|maiores\s+categorias|principais\s+categorias)\b/.test(t)) return 'ranking';
  if (/\b(porcentagem|percentual|quanto\s+por\s+cento|quantos?\s+%|%)\b/.test(t)) return 'percentual';
  if (/\b(saldo|sobrou|sobra|quanto\s+sobrou|economizei|guardei)\b/.test(t)) return 'saldo';
  if (/\b(menor|mais barato|menor gasto)\b/.test(t)) return 'menor';
  if (/\b(maior|mais caro|maior gasto|top)\b/.test(t)) return 'maior';
  if (/\b(quantos|quantas|quantidade|numero de|n[uú]mero de)\b/.test(t)) return 'contagem';
  if (/\b(media|médi\w*)\b/.test(t)) return 'media';
  if (/\b(quanto|total|soma|somei)\b/.test(t)) return 'soma';
  return null;
}

function acharEscopo(t: string): Escopo | null {
  if (/\b(gastos?\s+fixos?|recorrentes?|assinaturas?|mensalidades?)\b/.test(t)) return 'recorrentes';
  if (/\b(orcamento|orcamentos|limite\s+d\w+\s+categoria|estourei|dentro\s+do\s+limite)\b/.test(t)) return 'orcamento';
  if (/\b(meta|metas|objetivo|objetivos|falta\s+pra|falta\s+para)\b/.test(t)) return 'metas';
  return null;
}

const SEPARADORES_COMPARACAO = /\s(?:vs|versus|comparado\s+com|comparando\s+com|em\s+relacao\s+a|contra|ou)\s/;

function acharTextoLivre(t: string): string | null {
  for (const e of ESTABELECIMENTOS) {
    if (t.includes(e)) return e;
  }
  return null;
}

function acharExclusoes(t: string): { texto: string; excluir: string[] } {
  const excluir: string[] = [];
  let texto = t;
  const re = /\b(?:sem\s+contar|exceto|excluindo|fora|tirando|menos)\s+([a-z\s]+?)(?=$|\bem\b|\bno\b|\bna\b|\bde\b|,|\?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t)) !== null) {
    const cats = acharCategorias(m[1]);
    cats.forEach((c) => { if (!excluir.includes(c)) excluir.push(c); });
    texto = texto.replace(m[0], ' ');
  }
  return { texto: texto.replace(/\s+/g, ' ').trim(), excluir };
}

function acharNomeMeta(t: string): string | null {
  const m = t.match(/\bmeta\s+(?:d[aeo]\s+|para\s+|pra\s+)?([a-z0-9\s]{2,30})/);
  if (!m) return null;
  const nome = m[1].replace(/\b(esse|este|ano|mes|agora|ja)\b/g, '').trim();
  return nome || null;
}

function normalizarTexto(texto: string) {
  return norm(texto).replace(/[?!.,;]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** texto livre → consulta estruturada (ou null quando não reconhecido). */
export function interpretarPergunta(texto: string): ConsultaFinanceira | null {
  const bruto = normalizarTexto(texto);
  if (!bruto) return null;

  // Comparação entre dois períodos: "julho vs agosto", "esse mês comparado com o passado".
  let compararCom: JanelaTempo | undefined;
  let t = bruto;
  const sep = bruto.split(SEPARADORES_COMPARACAO);
  if (sep.length === 2 && sep[0].trim() && sep[1].trim()) {
    const dir = acharJanela(sep[1].trim());
    const esq = acharJanela(sep[0].trim());
    if (dir && esq) {
      compararCom = dir;
      t = sep[0].trim();
    }
  }

  const { texto: semExclusoes, excluir } = acharExclusoes(t);
  t = semExclusoes;

  const categorias = acharCategorias(t);
  const tipos = acharTipos(t);
  const agregacao = acharAgregacao(t);
  const janela = acharJanela(t);
  const escopo = acharEscopo(bruto);
  const textoLivre = acharTextoLivre(t);

  if (escopo === 'metas') {
    return {
      escopo: 'metas',
      agregacao: 'soma',
      tipos: ['gasto'],
      categorias: null,
      janela: janela ?? { kind: 'ano' },
      metaNome: acharNomeMeta(t),
    };
  }

  if (escopo === 'orcamento') {
    return {
      escopo: 'orcamento',
      agregacao: 'soma',
      tipos: ['gasto'],
      categorias: categorias.length ? categorias : null,
      janela: janela ?? { kind: 'mesCorrente' },
    };
  }

  if (escopo === 'recorrentes') {
    return {
      escopo: 'recorrentes',
      agregacao: 'soma',
      tipos: ['gasto'],
      categorias: categorias.length ? categorias : null,
      janela: janela ?? { kind: 'mesCorrente' },
    };
  }

  // Precisa reconhecer pelo menos o que perguntar e sobre o quê.
  if (!agregacao && !tipos) return null;
  if (!tipos && !categorias.length && !textoLivre && agregacao !== 'saldo' && agregacao !== 'ranking') {
    return null;
  }

  const agregacaoFinal: Agregacao = agregacao ?? 'soma';
  let tiposFinal: Tipo[];
  if (tipos) tiposFinal = tipos;
  else if (agregacaoFinal === 'saldo') tiposFinal = ['gasto', 'receita', 'rendimento'];
  else if (categorias.length === 1 && categorias[0] === 'Rendimento') tiposFinal = ['rendimento'];
  else tiposFinal = ['gasto'];

  return {
    escopo: 'lancamentos',
    agregacao: agregacaoFinal,
    tipos: tiposFinal,
    categorias: categorias.length ? categorias : null,
    ...(excluir.length ? { excluirCategorias: excluir } : {}),
    ...(textoLivre && !categorias.length ? { textoLivre } : {}),
    janela: janela ?? { kind: 'mesCorrente' },
    ...(compararCom ? { compararCom } : {}),
  };
}
