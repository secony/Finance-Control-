import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import {
  emptyAno, type AjusteSaldo, type AnoData, type MetaCategoria,
  type MetaNomeada, type Recorrente,
} from '@/lib/finance/constants';
import { toast } from 'sonner';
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
  metasCategorias: MetaCategoria[];
  recorrentes: Recorrente[];
  ajustes: AjusteSaldo[];
  saldoInicial: number;
  loading: boolean;
  loadError: boolean;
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
  const [metasCategorias, setMetasCategorias] = useState<MetaCategoria[]>([]);
  const [recorrentes, setRecorrentes] = useState<Recorrente[]>([]);
  const [ajustes, setAjustes] = useState<AjusteSaldo[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const carregouRef = useRef(false);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saldoInicial, setSaldoInicial] = useState(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Token de sequência: descarta respostas de reloads antigos que chegam atrasadas.
  const reqRef = useRef(0);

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
        setMetasCategorias([]);
        setRecorrentes([]);
        setAjustes([]);
      }
    });
    supabase.auth.getSession().then(({ data: d }) => {
      if (!d.session) setAuthReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const reload = useCallback(async (tentativa = 0): Promise<void> => {
    if (!uid) return;
    const token = ++reqRef.current;
    let res: Awaited<ReturnType<typeof fetchAno>>;
    try {
      res = await fetchAno(uid, ano);
    } catch {
      if (token !== reqRef.current) return;
      if (tentativa === 0) {
        toast.error('Não foi possível carregar seus dados. Tentando novamente…');
        if (retryRef.current) clearTimeout(retryRef.current);
        retryRef.current = setTimeout(() => { reload(1); }, 3000);
      } else if (!carregouRef.current) {
        setLoadError(true);
        setLoading(false);
      } else {
        toast.error('Não foi possível atualizar seus dados.');
      }
      return;
    }
    // Uma resposta mais nova já chegou — descarta esta.
    if (token !== reqRef.current) return;
    setData(res.data);
    setMetas(res.metas);
    setMetasNomeadas(res.metasNomeadas);
    setMetasCategorias(res.metasCategorias);
    setRecorrentes(res.recorrentes);
    setAjustes(res.ajustes);
    setSaldoInicial(res.saldoInicial);
    carregouRef.current = true;
    setLoadError(false);
    setLoading(false);
  }, [uid, ano]);

  useEffect(() => {
    if (!uid) { setLoading(false); return; }
    setLoading(true);
    setLoadError(false);
    carregouRef.current = false;
    reload();
    const unsub = subscribeRealtime(uid, () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => { reload(); }, 150);
    });
    return () => {
      unsub();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (retryRef.current) clearTimeout(retryRef.current);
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
    metasNomeadas, metasCategorias, recorrentes, ajustes, saldoInicial, loading, loadError, reload: () => reload(),
  };
}
