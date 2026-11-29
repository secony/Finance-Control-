import { fmtVal, pct } from '@/lib/finance/logic';

export interface FatiaRosca {
  categoria: string;
  valor: number;
  cor: string;
}

const R = 40;
const C = 2 * Math.PI * R;
const FOLGA = 1.5;

const centro = (v: number) => (v >= 1000 ? 'R$' + Math.round(v).toLocaleString('pt-BR') : fmtVal(v));

/** Rosca de despesas por categoria. Legenda em texto com valor e percentual (cor nunca é a única pista). */
export function RoscaCategorias({
  fatias, total, semLegenda = false,
}: { fatias: FatiaRosca[]; total: number; semLegenda?: boolean }) {
  let acumulado = 0;
  const arcos = total > 0
    ? fatias.map((f) => {
        const len = (f.valor / total) * C;
        const arco = { ...f, len: Math.max(0, len - FOLGA), offset: acumulado };
        acumulado += len;
        return arco;
      })
    : [];
  const resumo = fatias.map((f) => `${f.categoria} ${pct(f.valor, total)}%`).join(', ');

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <svg
        viewBox="0 0 112 112"
        className="size-36 shrink-0"
        role="img"
        aria-label={total > 0 ? `Despesas por categoria: ${resumo}` : 'Sem despesas neste mês'}
      >
        <circle cx="56" cy="56" r={R} fill="none" strokeWidth="16" style={{ stroke: 'var(--muted)' }} />
        <g transform="rotate(-90 56 56)" fill="none" strokeWidth="16">
          {arcos.map((a) => (
            <circle
              key={a.categoria} cx="56" cy="56" r={R}
              style={{ stroke: a.cor }}
              strokeDasharray={`${a.len} ${C}`}
              strokeDashoffset={-a.offset}
            />
          ))}
        </g>
        <text x="56" y="52" textAnchor="middle" fontSize="10" style={{ fill: 'var(--muted-foreground)' }}>Total</text>
        <text x="56" y="67" textAnchor="middle" fontSize="11.5" fontWeight="700" style={{ fill: 'var(--foreground)' }}>
          {centro(total)}
        </text>
      </svg>
      {semLegenda ? null : (
      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {fatias.map((f) => (
          <li key={f.categoria} className="flex items-center gap-2.5 text-sm">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: f.cor }} />
            <span className="min-w-0 flex-1 truncate">{f.categoria}</span>
            <span className="num shrink-0 text-muted-foreground">{fmtVal(f.valor)}</span>
            <span className="num w-10 shrink-0 text-right font-medium">{pct(f.valor, total)}%</span>
          </li>
        ))}
      </ul>
      )}
    </div>
  );
}
