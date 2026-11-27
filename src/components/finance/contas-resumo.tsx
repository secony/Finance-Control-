import { useEffect, useState } from 'react';
import { Landmark } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { ContaBancaria } from '@/lib/finance/constants';
import { fetchContas } from '@/lib/finance/data';
import { StatIcon } from './category-icon';

function sincronizada(iso: string | null) {
  if (!iso) return 'ainda não sincronizada';
  return `sincronizada em ${new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`;
}

export function ContasResumo({ uid, onVer }: { uid: string; onVer?: () => void }) {
  const [contas, setContas] = useState<ContaBancaria[] | null>(null);

  useEffect(() => {
    let cancelado = false;
    fetchContas(uid).then((c) => { if (!cancelado) setContas(c); }).catch(() => { if (!cancelado) setContas([]); });
    return () => { cancelado = true; };
  }, [uid]);

  return (
    <Card className="rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">Contas conectadas</h2>
        {onVer ? <Button variant="ghost" size="sm" onClick={onVer}>{contas?.length ? 'Gerenciar' : 'Conectar'}</Button> : null}
      </div>
      {contas == null ? (
        <p className="mt-3 text-sm text-muted-foreground">Carregando…</p>
      ) : contas.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Nenhuma conta conectada. Conecte pelo Open Finance para importar transações sozinho.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {contas.slice(0, 3).map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <StatIcon icon={Landmark} color="var(--cat-2)" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{c.instituicao}</p>
                <p className="truncate text-xs text-muted-foreground">{c.tipoConta || 'Conta'} · {sincronizada(c.ultimaSincronizacao)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
