/**
 * Célula CSV segura:
 *  - aspas internas escapadas (" vira "");
 *  - texto que começaria com = + - @ (ou tab/CR) ganha um apóstrofo, para o Excel/Sheets não executá-lo como fórmula.
 *    As descrições vêm do banco (Open Finance), então não são confiáveis.
 */
export function celulaCsv(valor: unknown): string {
  let t = String(valor ?? '');
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
}

export const csvDeLinhas = (linhas: unknown[][]) => linhas.map((l) => l.map(celulaCsv).join(';')).join('\n');
