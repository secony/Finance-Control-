import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtVal } from '@/lib/finance/logic';

export interface PontoFluxo {
  mes: string;
  entradas: number;
  saidas: number;
}

const compacto = (v: number) => (v >= 1000 ? `R$${(v / 1000).toFixed(1).replace('.', ',')}k` : `R$${Math.round(v)}`);

/** Entradas contra saídas, mês a mês. */
export function FluxoMensalChart({ dados }: { dados: PontoFluxo[] }) {
  const eixo = { fill: 'var(--muted-foreground)', fontSize: 12 };
  const totalE = dados.reduce((a, d) => a + d.entradas, 0);
  const totalS = dados.reduce((a, d) => a + d.saidas, 0);
  return (
    <div>
      <div role="img" aria-label={`Entradas e saídas por mês. Total de entradas ${fmtVal(totalE)} e de saídas ${fmtVal(totalS)}.`}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={dados} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} barGap={3}>
            <CartesianGrid strokeDasharray="4 4" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={eixo} />
            <YAxis tickLine={false} axisLine={false} width={54} tick={eixo} tickFormatter={compacto} />
            <Tooltip
              cursor={{ fill: 'var(--muted)', fillOpacity: 0.5 }}
              contentStyle={{
                background: 'var(--popover)', border: '1px solid var(--border)',
                borderRadius: 10, color: 'var(--popover-foreground)', fontSize: 12,
              }}
              formatter={(v, n) => [fmtVal(Number(v)), String(n)]}
            />
            <Bar dataKey="entradas" name="Entradas" fill="var(--success)" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
            <Bar dataKey="saidas" name="Saídas" fill="var(--destructive)" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 flex gap-5 text-xs text-muted-foreground">
        <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-sm bg-success" />Entradas</li>
        <li className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-sm bg-destructive" />Saídas</li>
      </ul>
    </div>
  );
}
