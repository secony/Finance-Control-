import { describe, it } from 'node:test';
import { deepStrictEqual } from 'node:assert';
import { filterTransactionKind } from './transaction-filter';

describe('Ver todos os rendimentos', () => {
  const rows = [{ tipo: 'receitas', id: 1 }, { tipo: 'rendimentos', id: 2 }, { tipo: 'gastos', id: 3 }];
  it('exibe somente rendimentos, não receitas ou gastos', () => {
    deepStrictEqual(filterTransactionKind(rows, true).map((row) => row.id), [2]);
  });
  it('restaura os lançamentos ao limpar o filtro de rendimento', () => {
    deepStrictEqual(filterTransactionKind(rows, false).map((row) => row.id), [1, 2, 3]);
  });
});