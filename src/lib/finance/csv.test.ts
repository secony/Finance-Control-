import { describe, it } from 'node:test';
import { strictEqual } from 'node:assert';
import { celulaCsv, csvDeLinhas } from './csv';

describe('celulaCsv', () => {
  it('mantém texto comum entre aspas', () => strictEqual(celulaCsv('Mercado'), '"Mercado"'));
  it('escapa aspas internas', () => strictEqual(celulaCsv('Pizza "grande"'), '"Pizza ""grande"""'));
  it('neutraliza fórmulas', () => {
    strictEqual(celulaCsv('=HYPERLINK("http://x")'), '"\'=HYPERLINK(""http://x"")"');
    strictEqual(celulaCsv('+55 11 9999'), '"\'+55 11 9999"');
    strictEqual(celulaCsv('-cmd'), '"\'-cmd"');
    strictEqual(celulaCsv('@SUM(A1)'), '"\'@SUM(A1)"');
  });
  it('não mexe em valores numéricos positivos nem em datas', () => {
    strictEqual(celulaCsv('12,50'), '"12,50"');
    strictEqual(celulaCsv('2026-11-09 (Semana 2)'), '"2026-11-09 (Semana 2)"');
  });
  it('trata null e undefined como vazio', () => {
    strictEqual(celulaCsv(null), '""');
    strictEqual(celulaCsv(undefined), '""');
  });
});

describe('csvDeLinhas', () => {
  it('separa por ; e por quebra de linha', () => {
    strictEqual(csvDeLinhas([['a', 'b'], ['c', '=d']]), '"a";"b"\n"c";"\'=d"');
  });
});
