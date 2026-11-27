import { describe, it } from 'node:test';
import { deepStrictEqual, ok, strictEqual } from 'node:assert';
import { emptyAno, type Lancamento, type MesId, type Recorrente, type Tipo } from './constants';
import { analisarMes, alertasOrcamento } from './insights';

let seq = 0;
function lanc(mes: MesId, tipo: Tipo, data: string, valor: number, categoria: string | null = null, recorrenteId: string | null = null): Lancamento {
  return {
    id: `l${++seq}`, ano: 2026, mes, tipo, categoria, semana: 1, valor, descricao: '',
    recorrenteId, origem: 'manual', pluggyTransactionId: null, data, created_at: `2026-01-01T00:00:${String(seq).padStart(2, '0')}Z`,
  };
}
function cenario() {
  const data = emptyAno();
  data.out.receitas.push(lanc('out', 'receita', '2026-10-05', 1000));
  data.out.gastos.push(
    lanc('out', 'gasto', '2026-10-02', 100, 'Alimentação'),
    lanc('out', 'gasto', '2026-10-10', 50, 'Transporte'),
    lanc('out', 'gasto', '2026-10-20', 200, 'Alimentação'),
    lanc('out', 'gasto', '2026-10-28', 70, 'Lazer'),
  );
  data.nov.receitas.push(lanc('nov', 'receita', '2026-11-05', 1200));
  data.nov.gastos.push(
    lanc('nov', 'gasto', '2026-11-03', 180, 'Alimentação'),
    lanc('nov', 'gasto', '2026-11-08', 120, 'Lazer'),
    lanc('nov', 'gasto', '2026-11-09', 400, 'Moradia', 'r1'),
  );
  const pendentes: Recorrente[] = [{
    id: 'r2', tipo: 'gasto', categoria: 'Outros', valor: 50, descricao: 'Streaming', semana: 1, ativo: true, created_at: '',
  }];
  const metasCategorias = [{ id: 'm1', ano: 2026, mes: 'nov' as MesId, categoria: 'Alimentação', valorLimite: 200 }];
  return { data, pendentes, metasCategorias };
}

describe('analisarMes', () => {
  const { data, pendentes, metasCategorias } = cenario();
  const a = analisarMes({ data, ano: 2026, mesIdx: 10, hoje: new Date(2026, 10, 12), metas: {}, metasCategorias, pendentes });

  it('acumula o gasto até hoje e compara com o mesmo ponto do mês anterior', () => {
    strictEqual(a.gastoAtual, 700);
    strictEqual(a.anteriorMesmoPonto, 150);
    strictEqual(a.mesAnteriorNome, 'outubro');
    strictEqual(a.diasNoMes, 30);
    strictEqual(a.diasRestantes, 18);
  });

  it('projeta usando só gastos variáveis na média e soma os fixos pendentes', () => {
    strictEqual(a.projecao.mediaDiariaVariavel, 25);
    strictEqual(a.projecao.gastoProjetado, 700 + 25 * 18 + 50);
    strictEqual(a.projecao.sobraProjetada, 0);
    strictEqual(a.projecao.tetoGasto, 700);
    ok((a.projecao.porDiaParaMeta ?? 0) < 0);
    strictEqual(a.projecao.baixaConfianca, false);
  });

  it('série tem um ponto por dia, termina na projeção e não tem "atual" no futuro', () => {
    strictEqual(a.pontos.length, 30);
    strictEqual(a.pontos[11].atual, 700);
    strictEqual(a.pontos[12].atual, null);
    strictEqual(a.pontos[10].projecao, null);
    strictEqual(a.pontos[11].projecao, 700);
    strictEqual(a.pontos[29].projecao, a.projecao.gastoProjetado);
    strictEqual(a.pontos[29].anterior, 420);
  });

  it('gera no máximo 3 frases, em ordem de prioridade, com causa principal', () => {
    deepStrictEqual(a.leitura.map((i) => i.id), ['orcamento', 'projecao', 'ritmo']);
    ok(a.leitura[0].texto.startsWith('Alimentação já usou 90% do limite'));
    ok(a.leitura[1].texto.includes('não é alcançável'));
    ok(a.leitura[2].texto.includes('a mais que no mesmo ponto de outubro'));
    ok(a.leitura[2].texto.includes('principalmente em Moradia'));
  });
});

describe('casos de borda', () => {
  it('janeiro não compara com mês anterior', () => {
    const data = emptyAno();
    data.jan.receitas.push(lanc('jan', 'receita', '2026-01-02', 1000));
    data.jan.gastos.push(lanc('jan', 'gasto', '2026-01-03', 100, 'Lazer'));
    const a = analisarMes({ data, ano: 2026, mesIdx: 0, hoje: new Date(2026, 0, 10), metas: {}, metasCategorias: [], pendentes: [] });
    strictEqual(a.anteriorMesmoPonto, null);
    ok(a.pontos.every((p) => p.anterior === null));
    ok(!a.leitura.some((i) => i.id === 'ritmo'));
  });

  it('com poucos dias de dados marca baixa confiança e omite a frase de projeção', () => {
    const { data } = cenario();
    const a = analisarMes({ data, ano: 2026, mesIdx: 10, hoje: new Date(2026, 10, 3), metas: {}, metasCategorias: [], pendentes: [] });
    strictEqual(a.projecao.baixaConfianca, true);
    ok(!a.leitura.some((i) => i.id === 'projecao'));
  });

  it('sem entradas registradas não inventa sobra nem meta por dia', () => {
    const data = emptyAno();
    data.nov.gastos.push(lanc('nov', 'gasto', '2026-11-02', 80, 'Lazer'));
    const a = analisarMes({ data, ano: 2026, mesIdx: 10, hoje: new Date(2026, 10, 15), metas: {}, metasCategorias: [], pendentes: [] });
    strictEqual(a.projecao.sobraProjetada, null);
    strictEqual(a.projecao.porDiaParaMeta, null);
    ok(!a.leitura.some((i) => i.id === 'projecao'));
  });

  it('último dia do mês: sem dias restantes, projeção = gasto atual', () => {
    const { data } = cenario();
    const a = analisarMes({ data, ano: 2026, mesIdx: 10, hoje: new Date(2026, 10, 30), metas: {}, metasCategorias: [], pendentes: [] });
    strictEqual(a.diasRestantes, 0);
    strictEqual(a.projecao.gastoProjetado, a.gastoAtual);
    strictEqual(a.projecao.porDiaParaMeta, null);
  });

  it('mês anterior com menos dias usa o total depois do último dia', () => {
    const data = emptyAno();
    data.fev.gastos.push(lanc('fev', 'gasto', '2026-02-27', 90, 'Lazer'));
    data.mar.gastos.push(lanc('mar', 'gasto', '2026-03-31', 10, 'Lazer'));
    const a = analisarMes({ data, ano: 2026, mesIdx: 2, hoje: new Date(2026, 2, 31), metas: {}, metasCategorias: [], pendentes: [] });
    strictEqual(a.anteriorMesmoPonto, 90);
  });
});

describe('alertasOrcamento', () => {
  it('só lista categorias a partir de 90% do limite, da pior para a melhor', () => {
    const { data } = cenario();
    const lim = [
      { id: 'a', ano: 2026, mes: 'nov' as MesId, categoria: 'Alimentação', valorLimite: 200 },
      { id: 'b', ano: 2026, mes: 'nov' as MesId, categoria: 'Lazer', valorLimite: 100 },
      { id: 'c', ano: 2026, mes: 'nov' as MesId, categoria: 'Moradia', valorLimite: 1000 },
    ];
    const r = alertasOrcamento(data, 'nov', lim);
    deepStrictEqual(r.map((x) => x.categoria), ['Lazer', 'Alimentação']);
    strictEqual(r[0].estourou, true);
    strictEqual(r[1].estourou, false);
  });
});
