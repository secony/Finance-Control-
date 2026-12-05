import { describe, it } from 'node:test';
import { deepStrictEqual, ok, strictEqual } from 'node:assert';
import { emptyAno, type AjusteSaldo, type Lancamento, type MesId, type Tipo } from './constants';
import {
  calcularPrevisoes, calcularProgressoMeta, computeMes, computeSaldos, explicarScore, fmt, fmtVal,
} from './logic';

let seq = 0;
function lanc(mes: MesId, tipo: Tipo, valor: number, categoria: string | null = null): Lancamento {
  return {
    id: `l${++seq}`, ano: 2026, mes, tipo, categoria, semana: 1, valor, descricao: '',
    recorrenteId: null, origem: 'manual', pluggyTransactionId: null,
    data: `2026-${String(['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'].indexOf(mes) + 1).padStart(2, '0')}-10`,
    created_at: '',
  };
}

describe('formatação de moeda', () => {
  it('formata positivos em pt-BR', () => strictEqual(fmtVal(1234.5), 'R$1.234,50'));
  it('mostra o sinal antes do R$ nos negativos', () => {
    strictEqual(fmtVal(-50), '−R$50,00');
    strictEqual(fmt(-5), '−R$5,00');
  });
  it('não mostra "−R$0,00" para valores que arredondam para zero', () => strictEqual(fmtVal(-0.001), 'R$0,00'));
  it('fmt mostra travessão para zero', () => strictEqual(fmt(0), '—'));
});

describe('saldos e totais', () => {
  it('totais do mês', () => {
    const d = emptyAno();
    d.jan.receitas.push(lanc('jan', 'receita', 1000));
    d.jan.rendimentos.push(lanc('jan', 'rendimento', 20));
    d.jan.gastos.push(lanc('jan', 'gasto', 300, 'Lazer'));
    const c = computeMes(d, 'jan');
    strictEqual(c.totalEntradas, 1020);
    strictEqual(c.totalGastos, 300);
    strictEqual(c.economiaReal, 720);
  });

  it('acumula economia e aplica o ajuste a partir do mês em que foi registrado', () => {
    const d = emptyAno();
    d.jan.receitas.push(lanc('jan', 'receita', 1000));
    d.jan.gastos.push(lanc('jan', 'gasto', 400, 'Lazer'));
    d.fev.receitas.push(lanc('fev', 'receita', 500));
    const ajuste: AjusteSaldo = { id: 'a', ano: 2026, mes: 'fev', valorInformado: 0, valorCalculado: 0, diferenca: -50, motivo: null, created_at: '' };
    const s = computeSaldos(d, 100, [ajuste]);
    strictEqual(s.jan, 700);   // 100 + 600
    strictEqual(s.fev, 1150);  // 700 - 50 + 500
    strictEqual(s.dez, 1150);
  });

  it('gasto sem categoria fica em "Sem categoria" e categoria desconhecida vai para Outros', () => {
    const d = emptyAno();
    d.jan.gastos.push(lanc('jan', 'gasto', 10, null), lanc('jan', 'gasto', 20, 'Inexistente'));
    const c = computeMes(d, 'jan');
    strictEqual(c.catWeeks['Sem categoria'][0], 10);
    strictEqual(c.catWeeks['Outros'][0], 20);
  });
});

describe('previsões e metas', () => {
  it('estima em quantos meses o saldo zera quando a média de economia é negativa', () => {
    const d = emptyAno();
    d.jan.receitas.push(lanc('jan', 'receita', 800));
    d.jan.gastos.push(lanc('jan', 'gasto', 1000, 'Lazer'));
    const p = calcularPrevisoes(d, 1000, 'jan');
    strictEqual(p.mediaEconomia, -200);
    strictEqual(p.mesesAteZerar, 4); // saldo 800 / 200
  });

  it('progresso da meta: falta, percentual e meses necessários', () => {
    const p = calcularProgressoMeta({ valorAlvo: 1000, valorAtual: 250 }, 100);
    strictEqual(p.falta, 750);
    strictEqual(p.pct, 25);
    strictEqual(p.mesesNecessarios, 8);
    strictEqual(calcularProgressoMeta({ valorAlvo: 1000, valorAtual: 1200 }, 100).pct, 100);
    strictEqual(calcularProgressoMeta({ valorAlvo: 1000, valorAtual: 250 }, 0).mesesNecessarios, null);
  });
});

describe('explicação do score', () => {
  it('concorda a preposição com o artigo ("do", "da"), nunca "de o" / "de a"', () => {
    const d = emptyAno();
    d.jan.receitas.push(lanc('jan', 'receita', 1000));
    d.jan.gastos.push(lanc('jan', 'gasto', 950, 'Lazer'));
    d.fev.receitas.push(lanc('fev', 'receita', 1000));
    d.fev.gastos.push(lanc('fev', 'gasto', 100, 'Lazer'));
    const e = explicarScore(d, {}, 0, 'fev');
    ok(e.diff > 0, 'a nota deveria subir');
    ok(e.texto.startsWith('Sua nota subiu'));
    ok(/por causa d[oa] /.test(e.texto), e.texto);
    ok(!/ de [oa] /.test(e.texto), e.texto);
  });

  it('casos sem comparação', () => {
    const d = emptyAno();
    strictEqual(explicarScore(d, {}, 0, 'jan').diff, 0);
    deepStrictEqual(Object.keys(explicarScore(d, {}, 0, 'fev')), ['texto', 'diff']);
  });
});
