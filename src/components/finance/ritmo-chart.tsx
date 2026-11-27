import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import type { AnaliseMes } from '@/lib/finance/insights';
import { fmtVal } from '@/lib/finance/logic';

const compacto = (v: number) => (v >= 1000 ? `R$${(v / 1000).toFixed(1).replace('.', ',')}k` : `R$${Math.round(v)}`);

function Amostra({ dash, cor, largura = 2 }: { dash?: string; cor: string; largura?: number }) {
  return (
    <svg width="22" height="8" aria-hidden="true">
      <line x1="1" y1="4" x2="21" y2="4" strokeWidth={largura} strokeDasharray={dash} strokeLinecap="round" style={{ stroke: cor }} />
    </svg>
  );
}

/** Gasto acumulado dia a dia: mês atual, mês anterior, projeção e teto para bater a meta. */
export function RitmoChart({ analise }: { analise: AnaliseMes }) {
  const { pontos, diasNoMes, projecao, mesNome, mesAnteriorNome, diaAtual, gastoAtual } = analise;
  const temAnterior = pontos.some((p) => p.anterior != null);
  const teto = projecao.tetoGasto != null && projecao.tetoGasto > 0 ? projecao.tetoGasto : null;
  const descricao = `Gasto acumulado em ${mesNome}: ${fmtVal(gastoAtual)} até o dia ${diaAtual}, com projeção de ${fmtVal(projecao.gastoProjetado)} ao fim do mês.`;
  const eixo = { fill: 'var(--muted-foreground)', fontSize: 12 };

  return (
    <div>
      <div role="img" aria-label={descricao}>
        <ResponsiveContainer width="100%" height={210}>
          <LineChart data={pontos} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="dia" ticks={[1, 8, 15, 22, diasNoMes]} tickLine={false} axisLine={false} tick={eixo} />
            <YAxis
              tickLine={false} axisLine={false} width={54} tick={eixo} tickFormatter={compacto}
              domain={[0, (max: number) => Math.max(max, teto ?? 0)]}
            />
            <Tooltip
              cursor={{ stroke: 'var(--muted-foreground)', strokeOpacity: 0.35 }}
              contentStyle={{
                background: 'var(--popover)', border: '1px solid var(--border)',
                borderRadius: 10, color: 'var(--popover-foreground)', fontSize: 12,
              }}
              labelFormatter={(d) => `Dia ${d}`}
              formatter={(v, n) => [fmtVal(Number(v)), String(n)]}
            />
            {teto != null ? <ReferenceLine y={teto} stroke="var(--success)" strokeDasharray="6 4" /> : null}
            {temAnterior ? (
              <Line
                dataKey="anterior" name={mesAnteriorNome ?? 'Mês anterior'} stroke="var(--muted-foreground)"
                strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false}
              />
            ) : null}
            <Line
              dataKey="projecao" name="Projeção" stroke="var(--primary)" strokeWidth={2}
              strokeDasharray="2 4" strokeLinecap="round" dot={false} isAnimationActive={false}
            />
            <Line
              dataKey="atual" name={mesNome} stroke="var(--primary)" strokeWidth={2.5}
              dot={false} activeDot={{ r: 4 }} isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><Amostra cor="var(--primary)" largura={2.5} />{mesNome}</li>
        {temAnterior ? <li className="flex items-center gap-2"><Amostra cor="var(--muted-foreground)" dash="5 4" largura={1.5} />{mesAnteriorNome}</li> : null}
        <li className="flex items-center gap-2"><Amostra cor="var(--primary)" dash="2 4" />Projeção</li>
        {teto != null ? <li className="flex items-center gap-2"><Amostra cor="var(--success)" dash="6 4" largura={1.5} />Teto para a meta ({fmtVal(teto)})</li> : null}
      </ul>
    </div>
  );
}
