import { AlertTriangle, Info, TrendingUp, type LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { AnaliseMes, TomInsight } from '@/lib/finance/insights';
import { fmtVal } from '@/lib/finance/logic';
import { cn } from '@/lib/utils';

const VALOR = /(R\$\d[\d.]*,\d{2})/g;

const ICONE: Record<TomInsight, { Icon: LucideIcon; cls: string }> = {
  positivo: { Icon: TrendingUp, cls: 'text-success' },
  atencao: { Icon: AlertTriangle, cls: 'text-warning' },
  neutro: { Icon: Info, cls: 'text-muted-foreground' },
};

function Destacar({ texto }: { texto: string }) {
  return (
    <>
      {texto.split(VALOR).map((parte, i) =>
        i % 2 === 1 ? <span key={i} className="num whitespace-nowrap font-semibold">{parte}</span> : parte,
      )}
    </>
  );
}

function Numero({ rotulo, valor, tom }: { rotulo: string; valor: string; tom?: 'positivo' | 'negativo' }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{rotulo}</p>
      <p className={cn('num mt-0.5 truncate text-sm font-semibold', tom === 'positivo' && 'text-success', tom === 'negativo' && 'text-destructive')}>
        {valor}
      </p>
    </div>
  );
}

export function LeituraDoDia({ analise }: { analise: AnaliseMes }) {
  const { leitura, projecao: p } = analise;
  if (leitura.length === 0 && p.sobraProjetada == null) return null;
  const porDia = p.porDiaParaMeta;

  return (
    <Card className="rounded-2xl p-5">
      <h2 className="font-display text-lg font-semibold">Leitura do dia</h2>
      {leitura.length > 0 ? (
        <ul className="mt-3 divide-y divide-border">
          {leitura.map((i) => {
            const { Icon, cls } = ICONE[i.tom];
            return (
              <li key={i.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <Icon className={cn('mt-0.5 size-4 shrink-0', cls)} aria-hidden="true" />
                <p className="text-sm leading-relaxed"><Destacar texto={i.texto} /></p>
              </li>
            );
          })}
        </ul>
      ) : null}
      {p.sobraProjetada != null ? (
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
          <Numero
            rotulo="Sobra prevista"
            valor={`${p.sobraProjetada < 0 ? '−' : ''}${fmtVal(Math.abs(p.sobraProjetada))}`}
            tom={p.sobraProjetada >= p.meta ? 'positivo' : p.sobraProjetada < 0 ? 'negativo' : undefined}
          />
          <Numero rotulo="Meta do mês" valor={fmtVal(p.meta)} />
          <Numero
            rotulo="Gasto/dia p/ a meta"
            valor={porDia == null ? '—' : porDia > 0 ? fmtVal(porDia) : 'Fora de alcance'}
            tom={porDia != null && porDia <= 0 ? 'negativo' : undefined}
          />
        </div>
      ) : null}
      {p.baixaConfianca && p.sobraProjetada != null ? (
        <p className="mt-3 text-xs text-muted-foreground">Poucos dias de dados: a projeção ainda é instável.</p>
      ) : null}
    </Card>
  );
}
