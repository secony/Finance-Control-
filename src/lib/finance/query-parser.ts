import { CATS, MESES_IDS, MESES_NOMES, type MesId, type Tipo } from './constants';

/**
 * Interface estável entre "texto livre" e "consulta estruturada".
 * No futuro um LLM pode gerar este mesmo objeto — nada além do parser
 * conhece o texto original.
 */
export type JanelaTempo =
  | { kind: 'hoje' }
  | { kind: 'semana' }
  | { kind: 'mesCorrente' }
  | { kind: 'mes'; mes: MesId }
  | { kind: 'ano' };

export type Agregacao = 'soma' | 'contagem' | 'maior' | 'media';

export interface ConsultaFinanceira {
  agregacao: Agregacao;
  tipos: Tipo[];
  categoria: string | null;
  janela: JanelaTempo;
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

function acharCategoria(t: string): string | null {
  for (const cat of CATS) {
    if (t.includes(norm(cat))) return cat;
  }
  for (const [k, v] of Object.entries(CAT_SINONIMOS)) {
    if (new RegExp(`\\b${k}\\b`).test(t)) return v;
  }
  return null;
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
  if (/\bhoje\b/.test(t)) return { kind: 'hoje' };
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
  if (/\b(maior|mais caro|maior gasto|top)\b/.test(t)) return 'maior';
  if (/\b(quantos|quantas|quantidade|numero de|n[uú]mero de)\b/.test(t)) return 'contagem';
  if (/\b(media|médi\w*)\b/.test(t)) return 'media';
  if (/\b(quanto|total|soma|somei)\b/.test(t)) return 'soma';
  return null;
}

/** texto livre → consulta estruturada (ou null quando não reconhecido). */
export function interpretarPergunta(texto: string): ConsultaFinanceira | null {
  const t = norm(texto).replace(/[?!.,;]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;

  const categoria = acharCategoria(t);
  const tipos = acharTipos(t);
  const agregacao = acharAgregacao(t);
  const janela = acharJanela(t);

  // Precisa reconhecer pelo menos o que perguntar e sobre o quê.
  if (!agregacao && !tipos) return null;
  if (!tipos && !categoria) return null;

  const tiposFinal: Tipo[] = tipos ?? (categoria === 'Rendimento' ? ['rendimento'] : ['gasto']);

  return {
    agregacao: agregacao ?? 'soma',
    tipos: tiposFinal,
    categoria,
    janela: janela ?? { kind: 'mesCorrente' },
  };
}
