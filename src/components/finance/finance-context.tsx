import { createContext, useContext } from 'react';
import type { FinanceState } from '@/hooks/use-finance';
import type { MesId, MetaNomeada } from '@/lib/finance/constants';
import type { LancamentoEditing } from '@/components/finance/lancamento-modal';

export interface FinanceCtx {
  f: FinanceState & { uid: string };
  mesCorrente: MesId;
  saldoAtual: number;
  openNovoLancamento: () => void;
  openEditarLancamento: (e: LancamentoEditing) => void;
  openMeta: () => void;
  openGoal: (m: MetaNomeada | null) => void;
  openAjuste: () => void;
}

export const FinanceContext = createContext<FinanceCtx | null>(null);

export function useFinanceCtx(): FinanceCtx {
  const v = useContext(FinanceContext);
  if (!v) throw new Error('useFinanceCtx fora do layout');
  return v;
}

/** Converte "1".."12" em MesId; null se inválido. */
export function mesFromParam(p: string): MesId | null {
  if (!/^\d{1,2}$/.test(p)) return null;
  const n = Number(p);
  const ids = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'] as const;
  return n >= 1 && n <= 12 ? ids[n - 1] : null;
}
