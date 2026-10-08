import { describe, expect, it } from 'bun:test';
import { filterTransactionKind } from './transaction-filter';

describe('Ver todos os rendimentos', () => {
  const rows = [{ tipo: 'receitas', id: 1 }, { tipo: 'rendimentos', id: 2 }, { tipo: 'gastos', id: 3 }];
  it('exibe somente rendimentos, não receitas ou gastos', () => {
    expect(filterTransactionKind(rows, true).map((row) => row.id)).toEqual([2]);
  });
  it('restaura os lançamentos ao limpar o filtro de rendimento', () => {
    expect(filterTransactionKind(rows, false).map((row) => row.id)).toEqual([1, 2, 3]);
  });
});