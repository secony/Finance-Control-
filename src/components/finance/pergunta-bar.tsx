import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, HelpCircle, Loader2, Search, Sparkles } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { AnoData, MetaCategoria, MetaNomeada, Recorrente } from '@/lib/finance/constants';
import { interpretarPergunta, type ConsultaFinanceira } from '@/lib/finance/query-parser';
import { executarConsulta } from '@/lib/finance/query-run';
import { interpretarPerguntaLLM } from '@/lib/finance/pergunta-llm.functions';
import { fmtVal } from '@/lib/finance/logic';
import { cn } from '@/lib/utils';

const EXEMPLOS = [
  'quanto gastei com comida em julho',
  'quanto entrou essa semana',
  'quanto gastei esse mês',
  'qual foi meu maior gasto em agosto',
];

interface Resultado {
  pergunta: string;
  texto: string;
  valor: number | null;
  negativo: boolean;
  entendeu: boolean;
}

interface Props {
  data: AnoData;
  metasNomeadas?: MetaNomeada[];
  metasCategorias?: MetaCategoria[];
  recorrentes?: Recorrente[];
}

export function PerguntaBar({ data, metasNomeadas, metasCategorias, recorrentes }: Props) {
  const [texto, setTexto] = useState('');
  const [open, setOpen] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [res, setRes] = useState<Resultado | null>(null);
  const perguntarIA = useServerFn(interpretarPerguntaLLM);

  function aplicar(pergunta: string, q: ConsultaFinanceira) {
    const r = executarConsulta(q, data, { metasNomeadas, metasCategorias, recorrentes });
    const soGasto = q.escopo === 'lancamentos' && q.tipos.length === 1 && q.tipos[0] === 'gasto';
    setRes({
      pergunta,
      texto: r.texto,
      valor: r.quantidade === 0 || q.agregacao === 'ranking' ? null : r.valor,
      negativo: soGasto && q.agregacao !== 'saldo',
      entendeu: true,
    });
  }

  function naoEntendi(pergunta: string) {
    setRes({
      pergunta,
      texto: 'Não entendi essa pergunta, tenta perguntar de um jeito mais direto tipo \u201Cquanto gastei com X em Y\u201D.',
      valor: null,
      negativo: false,
      entendeu: false,
    });
  }

  async function responder(pergunta: string) {
    const q = interpretarPergunta(pergunta);
    if (q) {
      aplicar(pergunta, q);
      setOpen(true);
      return;
    }

    // Fast-path do regex falhou: tenta o fallback por IA.
    setCarregando(true);
    setRes({ pergunta, texto: 'Pensando na sua pergunta…', valor: null, negativo: false, entendeu: true });
    setOpen(true);
    try {
      const viaIA = await perguntarIA({ data: { texto: pergunta } });
      if (viaIA) aplicar(pergunta, viaIA);
      else naoEntendi(pergunta);
    } catch {
      naoEntendi(pergunta);
    } finally {
      setCarregando(false);
    }
  }

  const Icon = carregando ? Loader2 : !res?.entendeu ? HelpCircle : res.negativo ? ArrowDownRight : ArrowUpRight;

  return (
    <section className="flex flex-col gap-3">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => { e.preventDefault(); if (texto.trim()) responder(texto); }}
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Pergunte: quanto gastei com comida em julho?"
            aria-label="Pergunte sobre suas finanças"
            className="h-12 pl-9"
          />
        </div>
        <Button type="submit" className="h-12 shrink-0" disabled={carregando}>
          {carregando ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Perguntar
        </Button>
      </form>

      <div className="flex flex-wrap gap-2">
        {EXEMPLOS.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => { setTexto(ex); responder(ex); }}
            className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {ex}
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-normal text-muted-foreground">
              “{res?.pergunta}”
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <span
              className={cn(
                'grid size-12 place-items-center rounded-2xl',
                carregando || !res?.entendeu
                  ? 'bg-muted text-muted-foreground'
                  : res.negativo
                    ? 'bg-destructive/15 text-destructive'
                    : 'bg-success/15 text-success',
              )}
            >
              <Icon className={cn('size-5', carregando && 'animate-spin')} />
            </span>

            {!carregando && res?.valor != null ? (
              <p
                className={cn(
                  'num font-display text-4xl font-bold leading-none sm:text-5xl',
                  res.negativo ? 'text-destructive' : 'text-success',
                )}
              >
                {fmtVal(res.valor)}
              </p>
            ) : null}

            <p className="text-sm leading-relaxed text-muted-foreground">{res?.texto}</p>
          </div>

          <Button className="mt-1" onClick={() => setOpen(false)} disabled={carregando}>Fechar</Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
