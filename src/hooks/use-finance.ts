import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { emptyAno, type AnoData, type MesId, type MetaNomeada } from '@/lib/finance/constants';
import { computeSaldos } from '@/lib/finance/logic';
import { fetchAno, subscribeRealtime } from '@/lib/finance/data';

export interface FinanceState {
  authReady: boolean;
  uid: string | null;
  email: string;
  ano: number;
  setAno: (updater: (prev: number) => number) => void;
  data: AnoData;
  metas: Record<string, number>;
  setMetas: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  metasNomeadas: MetaNomeada[];
  saldoInicial: number;
  loading: boolean;
  reload: () => Promise<void>;
}

export function useFinance(): FinanceState {
  const [authReady, setAuthReady] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [ano, setAnoState] = useState(() => new Date().getFullYear());
  const [data, setData] = useState<AnoData>(() => emptyAno());
  const [metas, setMetas] = useState<Record<string, number>>({});
  const [metasNomeadas, setMetasNomeadas] = useState<MetaNomeada[]>([]);
  const [loading, setLoading] = useState(true);
  const saldoAnoRef = useRef<Record<number, number>>({});
  const [saldoInicial, setSaldoInicial] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      setAuthReady(true);
      if (session?.user) {
        setUid(session.user.id);
        setEmail(session.user.email || '');
      } else {
        setUid(null);
        setEmail('');
        setData(emptyAno());
        setMetas({});
        setMetasNomeadas([]);
      }
    });
    supabase.auth.getSession().then(({ data: d }) => {
      if (!d.session) setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async () => {
    if (!uid) return;
    const res = await fetchAno(uid, ano);
    setData(res.data);
    setMetas(res.metas);
    setMetasNomeadas(res.metasNomeadas);
    const inicial = res.saldoInicial > 0 || saldoAnoRef.current[ano] === undefined
      ? res.saldoInicial
      : saldoAnoRef.current[ano];
    saldoAnoRef.current[ano] = inicial;
    const s = computeSaldos(res.data, inicial);
    if (saldoAnoRef.current[ano + 1] === undefined) saldoAnoRef.current[ano + 1] = s['dez' as MesId];
    setSaldoInicial(inicial);
    setLoading(false);
  }, [uid, ano]);

  useEffect(() => {
    if (!uid) { setLoading(false); return; }
    setLoading(true);
    reload();
    const unsub = subscribeRealtime(uid, () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => { reload(); }, 150);
    });
    return () => {
      unsub();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [uid, ano, reload]);

  const setAno = useCallback((updater: (prev: number) => number) => {
    setAnoState((prev) => {
      const next = updater(prev);
      if (next > new Date().getFullYear() + 1) return prev;
      return next;
    });
  }, []);

  return {
    authReady, uid, email, ano, setAno, data, metas, setMetas,
    metasNomeadas, saldoInicial, loading, reload,
  };
}
