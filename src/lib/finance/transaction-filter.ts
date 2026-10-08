export function filterTransactionKind<T extends { tipo: string }>(rows: T[], rendimentosOnly: boolean): T[] {
  return rendimentosOnly ? rows.filter((row) => row.tipo === 'rendimentos') : rows;
}